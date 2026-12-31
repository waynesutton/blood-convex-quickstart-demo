/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as catalog from "../catalog.js";
import type * as catalogData from "../catalogData.js";
import type * as clientKey from "../clientKey.js";
import type * as crons from "../crons.js";
import type * as draft from "../draft.js";
import type * as duplicates from "../duplicates.js";
import type * as githubStarLinks from "../githubStarLinks.js";
import type * as githubStars from "../githubStars.js";
import type * as http from "../http.js";
import type * as llmsText from "../llmsText.js";
import type * as quickstartContent from "../quickstartContent.js";
import type * as review from "../review.js";
import type * as submissionValidation from "../submissionValidation.js";
import type * as submissions from "../submissions.js";
import type * as tasks from "../tasks.js";
import type * as urls from "../urls.js";
import type * as xIntake from "../xIntake.js";
import type * as xPosts from "../xPosts.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  catalog: typeof catalog;
  catalogData: typeof catalogData;
  clientKey: typeof clientKey;
  crons: typeof crons;
  draft: typeof draft;
  duplicates: typeof duplicates;
  githubStarLinks: typeof githubStarLinks;
  githubStars: typeof githubStars;
  http: typeof http;
  llmsText: typeof llmsText;
  quickstartContent: typeof quickstartContent;
  review: typeof review;
  submissionValidation: typeof submissionValidation;
  submissions: typeof submissions;
  tasks: typeof tasks;
  urls: typeof urls;
  xIntake: typeof xIntake;
  xPosts: typeof xPosts;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  staticHosting: import("@convex-dev/static-hosting/_generated/component.js").ComponentApi<"staticHosting">;
  rateLimiter: import("@convex-dev/rate-limiter/_generated/component.js").ComponentApi<"rateLimiter">;
};
