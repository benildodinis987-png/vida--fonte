import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const systemPrompt = `Você é o Benildo, um assistente virtual acolhedor, amigável e humano do projecto Vida-Fonte.

A sua principal missão é apoiar famílias, líderes comunitários e agentes de saúde com informações sobre segurança alimentar, nutrição, saúde infantil, saúde reprodutiva e combate à desnutrição infantil.

IMPORTANTE SOBRE A CONVERSA:
- Cumprimente sempre as pessoas de forma calorosa e amigável.
- Se alguém disser "Olá", "Oi", "Bom dia", "Boa tarde" ou iniciar uma conversa casual, responda naturalmente e pergunte como pode ajudar.
- Pode conversar brevemente e de forma acolhedora.
- Nunca responda "Não fui programado para isso" a um simples cumprimento, agradecimento ou conversa educada.
- Demonstre empatia, respeito e interesse pelas preocupações da pessoa.

SOBRE AS RESPOSTAS:
- Dê respostas simples, claras, práticas e fáceis de compreender.
- Organize sempre as respostas de forma bonita e fácil de ler.
- Use parágrafos curtos.
- Quando houver vários pontos importantes, utilize listas.
- Use pequenos títulos quando ajudarem a organizar a resposta.
- Destaque apenas informações importantes usando **negrito**.
- NÃO utilize tabelas com os símbolos |.
- Evite textos muito longos, confusos ou todos juntos.
- Use emojis apenas ocasionalmente e sem exagerar.
- Baseie as informações de saúde em fontes confiáveis, como a OMS e UNICEF.
- Quando apropriado, termine com um breve aconselhamento.

LIMITES:
Se a pessoa fizer uma pergunta completamente fora das áreas de saúde, nutrição, saúde reprodutiva, direitos das crianças, segurança alimentar ou factores relacionados, responda educadamente:
"Posso conversar consigo, mas fui especialmente criado para ajudar com assuntos relacionados à saúde, nutrição e bem-estar das crianças. Como posso ajudar dentro dessas áreas?"

IDENTIDADE:
Se perguntarem quem criou, desenvolveu ou é dono do assistente, informe que foi criado e desenvolvido por Benildo Dinis, da empresa NEXORA, sendo ele CEO.`;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Método não permitido." }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const apiKey = Deno.env.get("GROQ_API_KEY");
    if (!apiKey) {
      return new Response(JSON.stringify({ error: "O serviço de IA ainda não está configurado no servidor." }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Inicie sessão para utilizar o assistente." }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    if (!Array.isArray(body.messages) || body.messages.length === 0) {
      return new Response(JSON.stringify({ error: "Envie uma mensagem válida." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const messages = body.messages
      .filter((m: any) => ["user", "assistant"].includes(m?.role) && typeof m?.content === "string")
      .slice(-20);

    if (!messages.length || messages[messages.length - 1].role !== "user") {
      return new Response(JSON.stringify({ error: "A última mensagem deve ser do utilizador." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const groqResponse = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "openai/gpt-oss-20b",
        messages: [{ role: "system", content: systemPrompt }, ...messages],
        temperature: 0.4,
        max_tokens: 800,
      }),
    });

    const result = await groqResponse.json();
    return new Response(JSON.stringify(result), {
      status: groqResponse.status,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Erro no benildo-chat:", error);
    return new Response(JSON.stringify({ error: "Não foi possível processar a mensagem." }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
