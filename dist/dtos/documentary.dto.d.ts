export interface DocumentaryDto {
    id?: string | number | null;
    title?: string | null;
    description?: string | null;
    release_year?: number | string | null;
    topic?: string | null;
    creator?: string | null;
    runtime_minutes?: number | null;
    poster_url?: string | null;
    score?: number | null;
}
export type PartialDocumentaryDto = Partial<DocumentaryDto>;
