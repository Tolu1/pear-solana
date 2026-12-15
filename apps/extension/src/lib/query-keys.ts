export const betaAccessKeys = {
  all: ["beta-access"] as const,
};

export const supportedTokenKeys = {
  all: ["supported-tokens"] as const,
};

export const walletTokenKeys = {
  of: (address: string | null) => ["wallet-tokens", address] as const,
};
