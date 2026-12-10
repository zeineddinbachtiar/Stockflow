export declare const API_FORBIDDEN_ENVIRONMENT_VARIABLES: readonly string[];
export declare const SEED_FORBIDDEN_ENVIRONMENT_VARIABLES: readonly string[];
export declare const PLAYWRIGHT_ENVIRONMENT_VARIABLES: readonly string[];

export declare function createApiEnvironment(
  sourceEnvironment: Record<string, string | undefined>,
  overrides: Record<string, string | undefined>,
): Record<string, string | undefined>;

export declare function createSeedEnvironment(
  sourceEnvironment: Record<string, string | undefined>,
  overrides: Record<string, string | undefined>,
): Record<string, string | undefined>;

export declare function createPlaywrightEnvironment(
  sourceEnvironment: Record<string, string | undefined>,
  overrides: Record<string, string | undefined>,
): Record<string, string | undefined>;
