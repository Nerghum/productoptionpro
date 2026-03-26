import { json, type ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";

const STAGED_UPLOADS_CREATE = `#graphql
  mutation stagedUploadsCreate($input: [StagedUploadInput!]!) {
    stagedUploadsCreate(input: $input) {
      stagedTargets {
        url
        resourceUrl
        parameters {
          name
          value
        }
      }
      userErrors {
        field
        message
      }
    }
  }
`;

const FILE_CREATE = `#graphql
  mutation fileCreate($files: [FileCreateInput!]!) {
    fileCreate(files: $files) {
      files {
        alt
        fileStatus
        id
        ... on GenericFile {
          url
        }
        ... on MediaImage {
          image {
            url
          }
        }
      }
      userErrors {
        field
        message
      }
    }
  }
`;

type StagedTarget = {
  parameters: Array<{ name: string; value: string }>;
  resourceUrl: string;
  url: string;
};

function userErrorResponse(message: string, status = 400) {
  return json({ error: message }, { status });
}

function parseGraphqlPayload<T extends object>(payload: unknown, key: string) {
  if (
    !payload ||
    typeof payload !== "object" ||
    !("data" in payload) ||
    typeof payload.data !== "object" ||
    payload.data === null ||
    !(key in payload.data)
  ) {
    throw new Error("Unexpected GraphQL response.");
  }

  return (payload.data as Record<string, T>)[key];
}

async function uploadToStagedTarget(target: StagedTarget, file: File, isImage: boolean) {
  if (isImage) {
    const headers = new Headers();

    target.parameters.forEach((parameter) => {
      headers.set(parameter.name, parameter.value);
    });

    if (!headers.has("Content-Type") && file.type) {
      headers.set("Content-Type", file.type);
    }

    return fetch(target.url, {
      body: file,
      headers,
      method: "PUT",
    });
  }

  const uploadBody = new FormData();

  target.parameters.forEach((parameter) => {
    uploadBody.append(parameter.name, parameter.value);
  });
  uploadBody.append("file", file, file.name);

  return fetch(target.url, {
    body: uploadBody,
    method: "POST",
  });
}

export const action = async ({ request }: ActionFunctionArgs) => {
  const context = await authenticate.public.appProxy(request);

  if (!context.admin || !context.session) {
    return userErrorResponse("A valid shop session is required for uploads.", 401);
  }

  const formData = await request.formData();
  const fileEntry = formData.get("file");

  if (!(fileEntry instanceof File)) {
    return userErrorResponse("Upload request did not include a file.");
  }

  const kind = String(formData.get("kind") ?? "file");
  const isImage = kind === "image";
  const mimeType = fileEntry.type || (isImage ? "image/png" : "application/octet-stream");

  const stagedResponse = await context.admin.graphql(STAGED_UPLOADS_CREATE, {
    variables: {
      input: [
        {
          filename: fileEntry.name,
          mimeType,
          resource: isImage ? "IMAGE" : "FILE",
        },
      ],
    },
  });
  const stagedPayload = parseGraphqlPayload<{
    stagedTargets: StagedTarget[];
    userErrors: Array<{ message: string }>;
  }>(await stagedResponse.json(), "stagedUploadsCreate");

  if (stagedPayload.userErrors.length > 0) {
    return userErrorResponse(stagedPayload.userErrors[0].message);
  }

  const stagedTarget = stagedPayload.stagedTargets[0];

  if (!stagedTarget) {
    return userErrorResponse("Shopify did not return an upload target.");
  }

  const uploadResponse = await uploadToStagedTarget(stagedTarget, fileEntry, isImage);

  if (!uploadResponse.ok) {
    return userErrorResponse("Uploading the file to Shopify failed.", 502);
  }

  const fileCreateResponse = await context.admin.graphql(FILE_CREATE, {
    variables: {
      files: [
        {
          alt: String(formData.get("fieldLabel") ?? fileEntry.name),
          contentType: isImage ? "IMAGE" : "FILE",
          originalSource: stagedTarget.resourceUrl,
        },
      ],
    },
  });
  const fileCreatePayload = parseGraphqlPayload<{
    files: Array<{
      alt: string | null;
      fileStatus: string;
      id: string;
      image?: { url: string | null } | null;
      url?: string | null;
    }>;
    userErrors: Array<{ message: string }>;
  }>(await fileCreateResponse.json(), "fileCreate");

  if (fileCreatePayload.userErrors.length > 0) {
    return userErrorResponse(fileCreatePayload.userErrors[0].message);
  }

  const uploadedFile = fileCreatePayload.files[0];

  if (!uploadedFile) {
    return userErrorResponse("Shopify did not return the uploaded file.");
  }

  return json({
    file: {
      alt: uploadedFile.alt,
      fieldId: String(formData.get("fieldId") ?? ""),
      id: uploadedFile.id,
      name: fileEntry.name,
      status: uploadedFile.fileStatus,
      url: uploadedFile.image?.url ?? uploadedFile.url ?? stagedTarget.resourceUrl,
    },
  });
};
