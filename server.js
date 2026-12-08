import express from "express";
import { createRequestHandler } from "@react-router/express";
import * as build from "./build/server/index.js";

const app = express();
const port = Number(process.env.PORT) || 3000;

app.disable("x-powered-by");
app.set("trust proxy", process.env.RENDER === "true" ? 1 : false);
app.use("/assets", express.static("build/client/assets", {
  immutable: true,
  maxAge: "1y",
}));
app.use(express.static("build/client", { maxAge: "1h", redirect: false }));
app.use(createRequestHandler({ build, mode: "production" }));

const server = app.listen(port, "0.0.0.0", () => {
  console.log(`Listening on port ${port}`);
});

for (const signal of ["SIGTERM", "SIGINT"]) {
  process.once(signal, () => server.close());
}
