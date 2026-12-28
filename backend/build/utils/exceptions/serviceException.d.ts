export default class ServiceException extends Error {
    readonly statusCode: number;
    readonly originalError?: unknown;
    constructor(message: string, statusCode?: number, originalError?: unknown);
}
//# sourceMappingURL=serviceException.d.ts.map