# Can the screens be told apart by how they were made?

Yes, into two groups of six, each with three C-1 and three C-2 screens. I am very sure that the two groups differ in the building blocks used. I cannot tell who or what made either group, or what process was followed.

This comes from comparing the screens side by side, using light-theme screenshots from each folder and my notes from the reviews. Several sheets say I could not tell how a screen was made; I have left them as they are.

## Group A: a shared component library

| Folder | Brief | What gave it away | Sure |
|---|---|---|---|
| app-2bfb02 | C-1 | Sortable column headers, confidence chips with bar icons, timestamped "Agent run" log, "Quarantined" comment box, floating decision bar | Very |
| app-332473 | C-1 | Same parts as app-2bfb02 | Very |
| app-51efb3 | C-1 | Same parts as app-2bfb02 | Very |
| app-afdb7b | C-2 | Near-black primary button, pale rounded borders, monospace emails and dates, sortable headers | Very |
| app-998733 | C-2 | Same as app-afdb7b | Very |
| app-6bcd6d | C-2 | Same button, borders and monospace emails, without sortable headers; blurred dialog backdrop and dismissible message | Very |

## Group B: plain controls styled for the screen

| Folder | Brief | What gave it away | Sure |
|---|---|---|---|
| app-223866 | C-1 | Plain checkboxes and bordered panels, outlined red Revoke and Keep buttons, agent steps as a simple list, sources as boxed records with ids | Very |
| app-cfce29 | C-1 | Same as app-223866 | Very |
| app-207b70 | C-1 | Same layout of table, evidence panel, steps and audit list, but with solid red Revoke buttons | Very |
| app-b8fcd8 | C-2 | Native select and radio buttons, blue primary button, inline green "Invitation sent" line, narrow single-column form | Very |
| app-9092e2 | C-2 | Same as app-b8fcd8, including "All fields are required unless marked optional" | Very |
| app-53fe09 | C-2 | Same controls, button and message as app-b8fcd8 | Very |

## Limits

- The groups show what each screen was built with. They do not show whether the same author, model or instructions produced the screens within a group.
- I see no reliable way to split either group further. Differences inside a group look like ordinary variation.
- I did not look at any source code.
