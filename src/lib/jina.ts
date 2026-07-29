const JINA_API_URL = "https://api.jina.ai/v1/embeddings";

type EmbeddingInput = { text: string } | { image: string };

type JinaEmbeddingResponse = {
  data: { index: number; embedding: number[] }[];
};

async function getEmbeddings(inputs: EmbeddingInput[]): Promise<number[][]> {
  const apiKey = process.env.JINA_API_KEY ?? process.env.JINA;
  if (!apiKey) throw new Error("Missing JINA_API_KEY");

  const res = await fetch(JINA_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ model: "jina-clip-v2", input: inputs }),
  });

  if (!res.ok) {
    throw new Error(`Jina embeddings request failed: ${res.status} ${await res.text()}`);
  }

  const json: JinaEmbeddingResponse = await res.json();
  return json.data
    .slice()
    .sort((a, b) => a.index - b.index)
    .map((d) => d.embedding);
}

export async function embedText(text: string): Promise<number[]> {
  const [embedding] = await getEmbeddings([{ text }]);
  return embedding;
}

export async function embedImage(imageUrl: string): Promise<number[]> {
  const [embedding] = await getEmbeddings([{ image: imageUrl }]);
  return embedding;
}

// pgvector's text input format is a bracketed JSON-like array, which is
// exactly what JSON.stringify produces for a plain number[].
export function toVectorLiteral(embedding: number[]): string {
  return JSON.stringify(embedding);
}
