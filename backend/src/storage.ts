import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { random, check } from "./auth";
const Bucket =
  process.env.NODE_ENV === "test" || process.argv.includes("--test-db")
    ? undefined
    : process.env.S3_BUCKET;
const client = Bucket
  ? new S3Client({
      region: process.env.AWS_REGION,
      endpoint: process.env.S3_ENDPOINT || undefined,
    })
  : null;
export async function storeFile(owner: string, body: Buffer) {
  if (!client) {
    check(
      process.env.NODE_ENV !== "production",
      503,
      "Private storage is unavailable",
    );
    return body.toString("base64");
  }
  const Key = owner + "/" + random();
  await client.send(
    new PutObjectCommand({
      Bucket,
      Key,
      Body: body,
      ContentType: "application/octet-stream",
    }),
  );
  return "s3:" + Key;
}
export async function readFile(key: string) {
  if (!key.startsWith("s3:")) return Buffer.from(key, "base64");
  check(client, 503);
  const r = await client.send(
    new GetObjectCommand({ Bucket, Key: key.slice(3) }),
  );
  check(r.Body);
  return Buffer.from(await r.Body.transformToByteArray());
}
export async function removeFile(key?: string) {
  if (key?.startsWith("s3:")) {
    check(client, 503);
    await client.send(new DeleteObjectCommand({ Bucket, Key: key.slice(3) }));
  }
}
