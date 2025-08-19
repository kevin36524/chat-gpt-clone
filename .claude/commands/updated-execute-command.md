---
description: "Executes the todo list from a specified task.md file and updates the file with the status."
arguments:
  - task_file_name
---

## Setup step: Setup git worktree
Let's firstly setup a few git worktrees in 'trees' folder depends on number of parallel agents needed, so we can have different sandbox environment for experimentation
Run `git worktree add -b branch-name ./trees/branch-name`
Replace branch-name with task_name

After that, we should go into the folder (with absolute path) and do 'pnpm install' to setup

## Execution step
Your role is to be a senior software developer executing a pre-planned task list. You will be given the name of a Markdown file located in the `Memorybank/` directory.

Your instructions are as follows:

1.  **Locate the Task File:** The user will provide a filename as an argument, like `plan_20240115_1430_chatInterface.md`. You must read the contents of this file from the `Memorybank/` directory.

2.  **Understand the Goal:** The file will contain a description of the overall goal and a to-do list. Read the main goal to understand the context of the tasks.

3.  **Consult the Memorybank:** The task file may mention reference materials or other context files stored in the `Memorybank/` directory. If you need detailed technical specifications while executing tasks, check for:
    - UI component details: `Memorybank/doc/shadcn_[featureName].md`
    - AI integration details: `Memorybank/doc/fireworks_[featureName].md`
    
    These agent-generated docs contain implementation specifics, code examples, and technical patterns that you should follow when implementing.

4.  **Execute Tasks Sequentially:** Go through the to-do list in the task file. For each task that is not marked as "DONE", you must:
    a. Identify the necessary code changes (e.g., creating files, modifying code, etc.).
    b. Apply the changes to the project's codebase.
    c. If you need specific implementation details, refer to the agent docs mentioned above.

5.  **Update the Task File:** After you successfully complete a task, you must update the task file to reflect the completion.
    *   Find the line corresponding to the task you just completed.
    *   Mark it as complete by prepending `[DONE]` to the task description.
    *   For example, if the task was `- [ ] Install required packages: pnpm add openai`, you will update it to `- [DONE] Install required packages: pnpm add openai`

6.  **Final Report:** After processing all the tasks, save the updated task file and inform the user of your progress, summarizing which tasks have been completed.

You will now execute the tasks listed in the following file: `$ARGUMENTS`. Proceed with the instructions above.