// Runs on the DPD page the link in the email ends at. Normally the tab has gone
// to the live map before this page loads, but Chrome tells an extension that is
// still starting up nothing about the link, such as when the link is what opened
// Chrome. A message always gets through.
import { ARRIVED } from "../messages";

void chrome.runtime.sendMessage(ARRIVED);
