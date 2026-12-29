// What the server answered. A good answer that arrives cut, or that is not ours, is a lost connection and never an empty list
export async function readAnswer(response: Response) {
  return response.json().catch(() => {
    if (response.ok) throw new TypeError("Incomplete answer");
    return {};
  });
}
