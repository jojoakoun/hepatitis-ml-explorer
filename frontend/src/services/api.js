/** Scientific evidence returned by the FastAPI backend. */
/** Fetch a JSON response from the application API. */
export async function getEvidence() {
    const response = await fetch("/api/evidence");
    if (!response.ok) {
        throw new Error(`API request failed: ${response.status}`);
    }
    const evidence = await response.json();
    if (evidence.clinical_use_allowed !== false) {
        throw new Error("Unexpected deployment authorization.");
    }
    return evidence;
}
