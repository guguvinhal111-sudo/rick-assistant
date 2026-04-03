import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { message } = body;

    if (!message) {
      return Response.json({ reply: "Mensagem vazia." }, { status: 400 });
    }

    const response = await openai.responses.create({
      model: "gpt-4.1-mini",
      input: message,
    });

    return Response.json({
      reply: response.output_text || "Sem resposta da IA.",
    });
  } catch (error: any) {
    console.error("ERRO NA API:", error);

    let mensagem = "Erro ao falar com a IA 😢";

    if (error?.status === 429) {
      mensagem = "Sua conta da OpenAI está sem cota ou sem faturamento ativo.";
    }

    return Response.json({ reply: mensagem }, { status: 500 });
  }
}