const vscode = require("vscode");
const fs = require("fs");
const path = require("path");

function generateTree(dir, options, prefix = "") {
  const items = fs.readdirSync(dir);

  return items
    .filter(item => !options.ignore.includes(item))
    .map((item, index) => {
      const fullPath = path.join(dir, item);
      const isDir = fs.statSync(fullPath).isDirectory();
      const isLast = index === items.length - 1;

      const connector = isLast ? "└── " : "├── ";
      const nextPrefix = isLast ? "    " : "│   ";

      if (isDir) {
        return (
          prefix +
          connector +
          item +
          "\n" +
          generateTree(fullPath, options, prefix + nextPrefix)
        );
      } else if (options.showFiles) {
        return prefix + connector + item;
      }
      return "";
    })
    .filter(Boolean)
    .join("\n");
}

async function activate(context) {
	let disposable = vscode.commands.registerCommand(
	"folder-tree-pro.generate",
	async (uri) => {
		const clickedPath = uri?.fsPath;

		const workspace = vscode.workspace.workspaceFolders;
		if (!workspace) {
		vscode.window.showErrorMessage("Open a folder first.");
		return;
		}
		const targetDir = clickedPath ? clickedPath : workspace[0].uri.fsPath;
		const choice = await vscode.window.showQuickPick(
		[
			{ label: "1️⃣ All (Directories + Files)", value: "all" },
			{ label: "2️⃣ Only Directories", value: "dirs" },
			{ label: "3️⃣ Ignore Folders", value: "ignore" }
		],
		{ placeHolder: "Choose how to generate tree" }
		);

		if (!choice) return;

		let options = {
		showFiles: choice.value === "all",
		ignore: []
		};

		if (choice.value === "ignore") {
		const ignoreInput = await vscode.window.showInputBox({
			prompt: "Enter folders to ignore (comma separated)",
			value: "node_modules,.git"
		});

		const mode = await vscode.window.showQuickPick(
			[
			{ label: "➕ With Files", value: "all" },
			{ label: "📁 Only Folders", value: "dirs" }
			],
			{ placeHolder: "Choose output type after ignoring" }
		);

		options.showFiles = mode.value === "all";
		options.ignore = ignoreInput.split(",").map(s => s.trim());
		}
		const tree =
		path.basename(targetDir) + "\n" + generateTree(targetDir, options);
		const doc = await vscode.workspace.openTextDocument({
		content: tree,
		language: "plaintext"
		});
		await vscode.window.showTextDocument(doc);
		// vscode.env.clipboard.writeText(tree);
		vscode.window.showInformationMessage("Tree generated!");
	}
	);
  context.subscriptions.push(disposable);
}

module.exports = {
  activate
};
