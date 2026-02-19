# NebulaCode
![Nebula Code](nebula.jpg)

A CLI tool that automates code tasks through natural language commands.

## Overview

NebulaCode is an intelligent programming companion that executes your requests by interacting with your file system and shell environment. Describe what you need, and the AI handles file operations, code generation, and command execution.

## Features

- **File Operations**: Read and write files seamlessly
- **Shell Integration**: Execute bash commands and capture output
- **Multi-turn Conversations**: Maintains context across multiple interactions
- **OpenRouter Integration**: Powered by OpenRouter for reliable AI inference

## Installation

```bash
npm install
```

## Configuration

Set your API credentials:

```bash
export OPENROUTER_API_KEY=your_api_key_here
export OPENROUTER_BASE_URL=https://openrouter.ai/api/v1  # optional
```

## Usage

```bash
./your_program.sh -p "Your instruction here"
```

### Examples

```bash
./your_program.sh -p "Read package.json and show me the dependencies"
./your_program.sh -p "List all files in the current directory"
./your_program.sh -p "Create a new file called test.js with a hello world function"
```

## Requirements

- Node.js 18+
- OpenRouter API key

## License

MIT
