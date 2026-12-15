export interface SolanaRpcApiResponse<T> {
  result?: T;
  error?: { code: number; message: string };
}

export interface SolanaGetBalanceApiResponse {
  value: number;
}

export interface SolanaTokenAccountsApiResponse {
  value: {
    account: {
      data: {
        parsed: {
          info: {
            mint: string;
            tokenAmount: { amount: string; decimals: number };
          };
        };
      };
    };
  }[];
}

export interface SolanaLatestBlockhashApiResponse {
  value: { blockhash: string; lastValidBlockHeight: number };
}

interface SolanaTokenBalanceApiResponse {
  accountIndex: number;
  mint: string;
  owner?: string;
  uiTokenAmount: { amount: string };
}

/** `getTransaction` with jsonParsed encoding; null until confirmed. */
export type SolanaTransactionApiResponse = {
  meta: {
    err: unknown;
    preTokenBalances: SolanaTokenBalanceApiResponse[] | null;
    postTokenBalances: SolanaTokenBalanceApiResponse[] | null;
  } | null;
  transaction: {
    message: { accountKeys: { pubkey: string; signer: boolean }[] };
  };
} | null;
