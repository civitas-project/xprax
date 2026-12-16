import model from "../fixtures/atlas.json";
import { mount } from "../packages/dialog";
import { operation } from "../packages/operation";

const dialog = document.querySelector("dialog");
const trigger = document.querySelector<HTMLButtonElement>("#open");
const fallback = document.querySelector("h1");
if (!dialog || !trigger || !fallback) throw Error("Missing Atlas fixture");
const modal = mount(dialog, { fallback });
trigger.textContent = model.title;
trigger.dataset.id = model.trigger.id;
const title = dialog.querySelector("h2"),
	target = dialog.querySelector("p");
if (!title || !target) throw Error("Missing dialog labels");
title.textContent = model.title;
target.textContent = model.target;
let task = operation();
const callbacks: ((ok: boolean) => void)[] = [];
const render = () => {
	Object.assign(dialog.dataset, {
		state: task.state,
		attempt: callbacks.length,
		effects: callbacks.length,
	});
	for (const output of document.querySelectorAll("output")) {
		output.dataset.id = model.feedback.id;
		output.textContent = task.state === "ready" ? "" : task.state;
	}
};
trigger.onclick = () => {
	trigger.focus();
	if (task.state === "succeeded") {
		task = operation();
		callbacks.length = 0;
	}
	render();
	modal.request(true);
};
for (const action of model.actions) {
	const button = document.createElement("button");
	button.textContent = action.label;
	button.dataset.id = action.id;
	button.autofocus = action.id === model.initialFocus;
	button.onclick = () => {
		if (action.effect === "dismiss") {
			modal.request(false);
			return;
		}
		if (
			action.effect !== "submit" ||
			!("submit" in model.transitions[task.state])
		)
			return;
		const done = task.start();
		if (done) callbacks.push(done);
		render();
	};
	dialog.append(button);
}
Object.assign(window, {
	finish(index: number, ok: boolean) {
		callbacks[index](ok);
		render();
	},
});
