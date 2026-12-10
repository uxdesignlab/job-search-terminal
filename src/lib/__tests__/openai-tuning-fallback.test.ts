import OpenAI from "openai";
import { describe, expect, it } from "vitest";
import { OpenAIProvider, isUnsupportedTuningError } from "@/lib/ai/openai";

/** The 400 OpenAI returns when a model refuses the temperature it was sent, as a user saw it. */
function temperatureRefusal() {
  const message =
    "Unsupported value: 'temperature' does not support 0.3 with this model. Only the default (1) value is supported.";
  return new OpenAI.BadRequestError(
    400,
    { message, type: "invalid_request_error", param: "temperature", code: "unsupported_value" },
    message,
    new Headers()
  );
}

type Body = Record<string, unknown>;

/** A provider whose client records each request body and answers from `respond`. */
function providerWith(model: string, respond: (body: Body, call: number) => unknown) {
  const provider = new OpenAIProvider({ apiKey: "sk-test", model });
  const bodies: Body[] = [];
  const fake = {
    chat: {
      completions: {
        create: async (body: Body) => {
          bodies.push(body);
          return respond(body, bodies.length);
        },
      },
    },
  };
  (provider as unknown as { client: unknown }).client = fake;
  return { provider, bodies };
}

const reply = (content: string) => ({ choices: [{ message: { content } }] });

describe("OpenAI tuning the model refuses", () => {
  it("recognises the refusal and nothing else", () => {
    expect(isUnsupportedTuningError(temperatureRefusal())).toBe(true);
    expect(isUnsupportedTuningError(new Error("Unsupported value: 'temperature'"))).toBe(false);
    const other = new OpenAI.BadRequestError(400, { message: "context too long" }, "context too long", new Headers());
    expect(isUnsupportedTuningError(other)).toBe(false);
  });

  it("retries a rewrite once without temperature instead of failing it", async () => {
    // A model name the reasoning check does not know, so temperature goes out first.
    const { provider, bodies } = providerWith("future-model", (body) => {
      if ("temperature" in body) throw temperatureRefusal();
      return reply("Rewritten section");
    });

    const text = await provider.generateText([{ role: "user", content: "Improve this" }], {
      temperature: 0.3,
      reasoning: "low",
    });

    expect(text).toBe("Rewritten section");
    expect(bodies).toHaveLength(2);
    expect(bodies[0].temperature).toBe(0.3);
    expect(bodies[1]).not.toHaveProperty("temperature");
  });

  it("does the same for structured output", async () => {
    const { provider, bodies } = providerWith("future-model", (body) => {
      if ("temperature" in body) throw temperatureRefusal();
      return reply('{"ok":true}');
    });

    const result = await provider.generateJSON<{ ok: boolean }>([{ role: "user", content: "x" }], "{}", {
      temperature: 0.3,
    });

    expect(result).toEqual({ ok: true });
    expect(bodies).toHaveLength(2);
  });

  it("never sends temperature to a newer generation in the first place", async () => {
    const { provider, bodies } = providerWith("gpt-6", () => reply("ok"));
    await provider.generateText([{ role: "user", content: "x" }], { temperature: 0.3, reasoning: "low" });
    expect(bodies).toHaveLength(1);
    expect(bodies[0]).not.toHaveProperty("temperature");
    expect(bodies[0].reasoning_effort).toBe("low");
  });

  it("does not retry other bad requests", async () => {
    const { provider, bodies } = providerWith("future-model", () => {
      throw new OpenAI.BadRequestError(400, { message: "context too long" }, "context too long", new Headers());
    });
    await expect(provider.generateText([{ role: "user", content: "x" }], { temperature: 0.3 })).rejects.toThrow(
      /context too long/
    );
    expect(bodies).toHaveLength(1);
  });
});
