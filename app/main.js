import OpenAI from "openai";
import { readFileSync, writeFileSync } from "fs";
import { exec } from "child_process";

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

    //! If choices empty just call an error
    if (!response.choices || response.choices.length === 0) {
      throw new Error("no choices in response");
    }

    // Add the assistant's response to message history first
    const assistantMessage = response.choices[0].message;
    msgHistory.push(assistantMessage);

    let fileBuffer;
    if (assistantMessage.tool_calls) {
      for (const tool of response.choices[0].message.tool_calls) {
        const toolName = tool.function.name;
        const args = JSON.parse(tool.function.arguments);
        if (toolName == "Read") {
          fileBuffer = readFileSync(args.file_path, "utf-8");
          msgHistory.push({
            role: "tool",
            tool_call_id: tool.id,
            content: fileBuffer,
          });
        }
        if (toolName == "Write") {
          const content = args.content;
          writeFileSync(args.file_path, content);
          msgHistory.push({
            role: "tool",
            tool_call_id: tool.id,
            content: "Successfully wrote the file",
          });
        }
        if (toolName == "Bash") {
          const command = args.command;
          console.log(command)
          exec(command, (err, stdout, stderr) => {
            if (err) {
              console.log(err);
              msgHistory.push({
                role: "tool",
                tool_call_id: tool.id,
                content: err,
              });
            }
            msgHistory.push({
              role: "tool",
              tool_call_id: tool.id,
              stdout,
              stderr,
            });
          });
          msgHistory.push({
            role: "tool",
            tool_call_id: tool.id,
            content: "Successfully wrote the file",
          });
        }
      }
    } else {
      console.log(response.choices[0].message.content);
      break;
    }
  }
}

main();
