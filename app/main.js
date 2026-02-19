import OpenAI from "openai";
import { readFileSync } from "fs";

const msgHistory = [];

async function main() {
  // INITIAL SETUP
  const [, , flag, prompt] = process.argv;
  const apiKey = process.env.OPENROUTER_API_KEY;
  const baseURL =
    process.env.OPENROUTER_BASE_URL ?? "https://openrouter.ai/api/v1";

  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not set");
  }
  if (flag !== "-p" || !prompt) {
    throw new Error("error: -p flag is required");
  }

  const client = new OpenAI({
    apiKey: apiKey,
    baseURL: baseURL,
  });

  //------------------------------------------------------------------

  while (true) {
    msgHistory.push({ role: "user", content: prompt });

    const response = await client.chat.completions.create({
      model: "anthropic/claude-haiku-4.5",
      messages: msgHistory,
      tools: [
        {
          type: "function",
          function: {
            name: "Read",
            description: "Read and return the contents of a file",
            parameters: {
              type: "object",
              properties: {
                file_path: {
                  type: "string",
                  description: "The path to the file to read",
                },
              },
              required: ["file_path"],
            },
          },
        },
      ],
    });

    //! If choices empty just call an error
    if (!response.choices || response.choices.length === 0) {
      throw new Error("no choices in response");
    }

    let fileBuffer;
    if (response.choices[0].message.tool_calls) {
      for (tools of response.choices[0].message.tool_call) {
        const toolName = tool.function.name;
        const args = JSON.parse(tool.function.arguments);
        if (toolName == "Read")
          fileBuffer = readFileSync(args.file_path, "utf-8");
        console.log(fileBuffer);
        msgHistory.push(fileBuffer);
      }
    } else {
      console.log(response.choices[0].message.content);
      break;
    }
  }
}

main();
