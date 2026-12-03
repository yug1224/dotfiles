type Content = { type?: string; text?: string; data?: string };
type InteractionResponse = { steps?: { type?: string; content?: Content[] }[] };

const interact = async (apiKey: string, body: object): Promise<Content[]> => {
  const res = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify(body),
  });
  if (!res.ok) return [];
  const json = (await res.json()) as InteractionResponse;
  return (json.steps ?? []).filter((step) => step.type === 'model_output').flatMap((step) => step.content ?? []);
};

export const generateText = async (apiKey: string, model: string, input: string): Promise<string> => {
  const contents = await interact(apiKey, { model, input }).catch(() => []);
  return contents
    .filter((c) => c.type === 'text')
    .map((c) => c.text ?? '')
    .join('');
};

// API は GIF を返せないので MP4 で受け取る
export const generateVideo = async (apiKey: string, model: string, prompt: string): Promise<Buffer | undefined> => {
  const contents = await interact(apiKey, {
    model,
    input: prompt,
    response_format: { type: 'video', aspect_ratio: '16:9', duration: '3s', resolution: '360p' },
  }).catch(() => []);
  const data = contents.find((c) => c.type === 'video')?.data;
  return data ? Buffer.from(data, 'base64') : undefined;
};
