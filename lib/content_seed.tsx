"use client";
import { createContext, useContext } from "react";
import type { Project, Service, SiteSettings, Testimonial } from "./types";

export type ContentSeed = { settings?: SiteSettings; projects?: Project[]; services?: Service[]; testimonials?: Testimonial[] };

const Ctx = createContext<ContentSeed>({});

export const ContentSeedProvider = Ctx.Provider;
export const useContentSeed = () => useContext(Ctx);
