export function calculateRiskScore(severity) {
    switch (severity.toUpperCase()) {
        case "LOW":
            return 20;

        case "MEDIUM":
            return 50;

        case "HIGH":
            return 80;

        case "CRITICAL":
            return 100;

        default:
            return 10;
    }
}