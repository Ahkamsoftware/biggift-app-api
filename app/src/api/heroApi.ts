import axiosClient from "./axiosClient";
import type { HeroDocument, PublicHero, Slide } from "@/components/HomeHero/types";

export interface AdminHero {
  draft: HeroDocument;
  published: HeroDocument | null;
  defaults: HeroDocument;
  revision: number;
  published_at: string | null;
  has_unpublished_changes: boolean;
  problems: string[];
  warnings: string[];
}

export interface HeroAccess {
  read: boolean;
  update: boolean;
  publish: boolean;
}

export interface HeroRevision {
  id: number;
  published_at: string;
  published_by: string | null;
  mode: string;
}

const ADMIN = "/api/v1/admin/hero";
const data = <T>(request: Promise<{ data: T }>) => request.then((res) => res.data);

export const heroApi = {
  getPublic: () => data<PublicHero>(axiosClient.get("/api/v1/public/hero", { timeout: 6000 })),
  access: () => data<HeroAccess>(axiosClient.get(`${ADMIN}/access`)),
  get: () => data<AdminHero>(axiosClient.get(ADMIN)),
  saveDraft: (document: HeroDocument, revision: number) => data<AdminHero>(axiosClient.put(`${ADMIN}/draft`, { document, revision })),
  publish: (revision: number) => data<AdminHero>(axiosClient.post(`${ADMIN}/publish`, { revision })),
  discard: (revision: number) => data<AdminHero>(axiosClient.post(`${ADMIN}/discard`, { revision })),
  revisions: () => data<HeroRevision[]>(axiosClient.get(`${ADMIN}/revisions`)),
  restore: (id: number, revision: number) => data<AdminHero>(axiosClient.post(`${ADMIN}/revisions/${id}/restore`, { revision })),
  preview: (document: HeroDocument, on: string) =>
    data<{ slides: Slide[]; problems: string[]; warnings: string[] }>(axiosClient.post(`${ADMIN}/preview`, { document, on })),
  uploadImage: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return data<{ url: string }>(axiosClient.post(`${ADMIN}/images`, form, { headers: { "Content-Type": "multipart/form-data" } }));
  },
};
