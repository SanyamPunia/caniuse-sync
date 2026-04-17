import { spawn } from "child_process";

export function runUpdate(): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn("npx", ["update-browserslist-db@latest"], {
      stdio: "inherit",
      shell: true,
    });

    child.on("close", (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`update-browserslist-db exited with code ${code}`));
      }
    });

    child.on("error", (error) => {
      reject(
        new Error(`Failed to run update-browserslist-db: ${error.message}`),
      );
    });
  });
}
