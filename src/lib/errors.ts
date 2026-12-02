export class EngineError extends Error {
  code: string;
  detail?: string;

  constructor(code: string, detail?: string) {
    super(detail ? `${code}:${detail}` : code);
    this.name = "EngineError";
    this.code = code;
    this.detail = detail;
  }
}
