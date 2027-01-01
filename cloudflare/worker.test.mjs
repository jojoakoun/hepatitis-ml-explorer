import assert from "node:assert/strict";
import test from "node:test";

import {
    copyFile,
    mkdir,
    mkdtemp,
    rm,
    writeFile
} from "node:fs/promises";

import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

// Isolate synthetic test data from private model artifacts.
let root;
let worker;

test.before(async () => {
    root = await mkdtemp(join(tmpdir(), "hepatitis-ci-"));

    await mkdir(join(root, "cloudflare"));
    await mkdir(join(root, "deployment"));

    await copyFile(
        new URL("./worker.mjs", import.meta.url),
        join(root, "cloudflare/worker.mjs")
    );

    const fixture = {
        metadata: {},
        scenarios: [
            {
                endpoint: "/api/lab/gradient",
                input: { learning_rate: 0.1 },
                output: {}
            }
        ]
    };

    await writeFile(
        join(root, "deployment/cloudflare-reference.json"),
        JSON.stringify(fixture)
    );

    const module = await import(
        pathToFileURL(
            join(root, "cloudflare/worker.mjs")
        ).href
    );

    worker = module.default;
});

test.after(async () => {
    if (root) {
        await rm(root, { recursive: true, force: true });
    }
});

function request(path, body) {
    return new Request(`https://example.test${path}`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
    });
}

test("health endpoint prohibits clinical use", async () => {
    const response = await worker.fetch(
        new Request("https://example.test/api/health")
    );

    assert.equal(response.status, 200);

    const body = await response.json();

    assert.equal(body.status, "healthy");
    assert.equal(body.clinical_use_allowed, false);
    assert.equal(body.model_loaded, false);
});

test("unrestricted prediction is unavailable", async () => {
    const response = await worker.fetch(
        request("/api/predict", { rows: [] })
    );

    assert.equal(response.status, 404);
});

test("unexpected fields are rejected", async () => {
    const response = await worker.fetch(
        request("/api/lab/gradient", {
            learning_rate: 0.1,
            unexpected: true
        })
    );

    assert.equal(response.status, 400);
});

test("unknown scenarios are rejected", async () => {
    const response = await worker.fetch(
        request("/api/lab/gradient", {
            learning_rate: 999
        })
    );

    assert.equal(response.status, 422);
});

test("educational gradient descent reduces loss", async () => {
    const response = await worker.fetch(
        request("/api/lab/gradient", {
            learning_rate: 0.1
        })
    );

    assert.equal(response.status, 200);

    const body = await response.json();

    assert.equal(body.history.length, 61);

    assert.ok(
        body.history.at(-1).loss < body.history[0].loss
    );

    assert.equal(body.official_model_modified, false);
    assert.equal(body.clinical_use_allowed, false);
});
