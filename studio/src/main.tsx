import { render } from "solid-js/web";
import "../../styled-system/styles.css";
import { App } from "./app";
import "./studio.css";

export { App };

const root = document.getElementById("root");
if (root) render(App, root);
