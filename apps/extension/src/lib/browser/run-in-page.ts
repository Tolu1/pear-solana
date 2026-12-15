// Runs a self-contained function in the page's own JavaScript world, where
// wallets inject themselves. The function is serialized, so it may not use
// imports or anything from outside its own body.
export async function runInPage<Args extends unknown[], Result>(
  tabId: number,
  func: (...args: Args) => Result | Promise<Result>,
  args: Args,
): Promise<Awaited<Result>> {
  const [injection] = await chrome.scripting.executeScript({
    target: { tabId },
    world: "MAIN",
    func,
    args,
  });
  return injection.result as Awaited<Result>;
}
