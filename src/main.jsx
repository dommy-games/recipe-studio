import {createRoot} from "react-dom/client";
import {Provider} from "urql";
import {graphqlClient} from "./graphql/client.js";
import flowCss from "@xyflow/react/dist/style.css?inline";
import studioCss from "./style.css?inline";
import {App,StartupBoundary} from "./app.jsx";
// Load the two processed CSS bundles from the same authenticated JS response.
 // This avoids a second stylesheet HTTP request in private hosted environments.
 const stylesheet=document.createElement("style");
 stylesheet.dataset.recipeStudio="theme";
 stylesheet.textContent=flowCss+"\n"+studioCss;
 document.head.appendChild(stylesheet);
 createRoot(document.getElementById("root")).render(<StartupBoundary><Provider value={graphqlClient}><App/></Provider></StartupBoundary>);
