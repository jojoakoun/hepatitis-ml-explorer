import reference from "../deployment/cloudflare-reference.json"
    with { type: "json" };

// ============================================================
// RESPONSE HELPERS
// ============================================================

function json(data, status = 200) {
    return Response.json(data, {
        status,
        headers: {
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff"
        }
    });
}

// ============================================================
// LIGHTWEIGHT NUMERICAL ENGINE
// ============================================================

function sigmoid(value) {
    return 1 / (1 + Math.exp(-value));
}


function explainScore(original) {
    const contributions = original.contributions.map(term => ({
        ...term,
        contribution: term.value * term.coefficient
    }));

    const logit = contributions.reduce(
        (total, term) => total + term.contribution,
        original.intercept
    );

    const score = sigmoid(logit);
    const difference = Math.abs(score - original.score);

    if (difference > 1e-10) {
        throw new Error("Scientific parity check failed");
    }

    return {
        ...original,
        contributions,
        logit,
        score,
        reconstructed_score: score,
        difference,
        execution_mode: "live_reconstruction"
    };
}


function gradientDescent(rate) {
    const x = [-2, -1.5, -0.8, -0.3, 0.4, 0.8, 1.5, 2];
    const y = [0, 0, 0, 1, 0, 1, 1, 1];

    let weight = 0;
    let intercept = 0;

    const history = [];

    for (let iteration = 0; iteration <= 60; iteration++) {
        let loss = 0;
        let dw = 0;
        let db = 0;

        for (let i = 0; i < x.length; i++) {
            const logit = weight * x[i] + intercept;
            const score = sigmoid(logit);
            const error = score - y[i];

            loss += Math.max(logit, 0)
                + Math.log1p(Math.exp(-Math.abs(logit)))
                - y[i] * logit;

            dw += error * x[i];
            db += error;
        }

        loss /= x.length;
        dw /= x.length;
        db /= x.length;

        history.push({
            iteration,
            weight,
            intercept,
            loss,
            gradient_weight: dw,
            gradient_intercept: db
        });

        weight -= rate * dw;
        intercept -= rate * db;
    }

    return {
        learning_rate: rate,
        history,
        observations: x.map((value, index) => ({
            x: value,
            y: y[index]
        })),
        official_model_modified: false,
        clinical_use_allowed: false,
        execution_mode: "live_computation"
    };
}

// ============================================================
// PUBLIC API BOUNDARY
// ============================================================

const allowedFields = {
    "/api/studio/explain-score": "scenario",
    "/api/studio/train": "strength",
    "/api/lab/pipeline": "scenario",
    "/api/lab/engineer": "scenario",
    "/api/lab/gradient": "learning_rate"
};


async function readPayload(request) {
    const reader = request.body?.getReader();

    if (!reader) throw new Error("Missing request body");

    let size = 0;
    const chunks = [];

    while (true) {
        const { done, value } = await reader.read();

        if (done) break;

        size += value.byteLength;

        if (size > 4096) {
            await reader.cancel();
            throw new RangeError("Request too large");
        }

        chunks.push(value);
    }

    const bytes = new Uint8Array(size);
    let offset = 0;

    for (const chunk of chunks) {
        bytes.set(chunk, offset);
        offset += chunk.byteLength;
    }

    return JSON.parse(new TextDecoder().decode(bytes));
}

// ============================================================
// CLOUDFLARE WORKER
// ============================================================

export default {
    async fetch(request) {
        const path = new URL(request.url).pathname;

        if (request.method === "GET") {
            if (path === "/api/health") {
                return json({
                    status: "healthy",
                    model_loaded: false,
                    reference_loaded: true,
                    clinical_use_allowed: false
                });
            }

            if (Object.hasOwn(reference.metadata, path)) {
                return json(reference.metadata[path]);
            }

            return json({ detail: "Not found" }, 404);
        }

        if (
            request.method !== "POST" ||
            !Object.hasOwn(allowedFields, path)
        ) {
            return json({ detail: "Endpoint unavailable" }, 404);
        }

        let payload;

        try {
            payload = await readPayload(request);
        } catch (error) {
            return json(
                { detail: "Invalid demonstration request" },
                error instanceof RangeError ? 413 : 400
            );
        }

        const field = allowedFields[path];

        if (
            !payload ||
            typeof payload !== "object" ||
            Array.isArray(payload) ||
            Object.keys(payload).length !== 1 ||
            !Object.hasOwn(payload, field)
        ) {
            return json({ detail: "Unexpected request fields" }, 400);
        }

        const experiment = reference.scenarios.find(
            item => item.endpoint === path
                && item.input[field] === payload[field]
        );

        if (!experiment) {
            return json({ detail: "Invalid scenario" }, 422);
        }

        try {
            if (path === "/api/studio/explain-score") {
                return json(explainScore(experiment.output));
            }

            if (path === "/api/lab/gradient") {
                return json(gradientDescent(payload.learning_rate));
            }

            return json({
                ...experiment.output,
                execution_mode: "verified_reference"
            });

        } catch {
            return json({ detail: "Calculation failed" }, 500);
        }
    }
};
