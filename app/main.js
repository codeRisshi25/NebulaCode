import OpenAI from "openai";
import { readFile, writeFile } from "fs/promises";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);
const msgHistory = [];

async function main() {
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

  msgHistory.push({ role: "user", content: prompt });

  while (true) {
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
        {
          type: "function",
          function: {
            name: "Write",
            description: "Write content to a file",
            parameters: {
              type: "object",
              required: ["file_path", "content"],
              properties: {
                file_path: {
                  type: "string",
                  description: "The path of the file to write to",
                },
                content: {
                  type: "string",
                  description: "The content to write to the file",
                },
              },
            },
          },
        },
        {
          type: "function",
          function: {
            name: "Bash",
            description: "Execute a shell command",
            parameters: {
              type: "object",
              required: ["command"],
              properties: {
                command: {
                  type: "string",
                  description: "The command to execute",
                },
              },
            },
          },
        },
      ],
    });

    if (!response.choices || response.choices.length === 0) {
      throw new Error("no choices in response");
    }

    const assistantMessage = response.choices[0].message;
    msgHistory.push(assistantMessage);

    if (!assistantMessage.tool_calls || assistantMessage.tool_calls.length === 0) {
      // No tool calls — print final response and exit
      if (assistantMessage.content) {
        console.log(assistantMessage.content);
      }
      break;
    }

    // Process each tool call
    for (const tool of assistantMessage.tool_calls) {
      const toolName = tool.function.name;
      let args;
      try {
        args =
          typeof tool.function.arguments === "string"
            ? JSON.parse(tool.function.arguments)
            : tool.function.arguments;
      } catch (e) {
        msgHistory.push({
          role: "tool",
          tool_call_id: tool.id,
          content: `Error parsing arguments: ${e.message}`,
        });
        continue;
      }

      let toolResult = "";
      try {
        if (toolName === "Read") {
          toolResult = await readFile(args.file_path, "utf-8");
        } else if (toolName === "Write") {
          await writeFile(args.file_path, args.content);
          toolResult = "Successfully wrote the file";
        } else if (toolName === "Bash") {
          const { stdout, stderr } = await execAsync(args.command);
          toolResult = stdout || stderr || "Command executed";
        }
      } catch (error) {
        toolResult = `Error: ${error.message}`;
      }

      msgHistory.push({
        role: "tool",
        tool_call_id: tool.id,
        content: toolResult,
      });
    }
  }
}

main();