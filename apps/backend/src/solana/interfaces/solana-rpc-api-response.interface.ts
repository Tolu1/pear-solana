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
