You are a reviewer of user interfaces. In this folder there are 12 screens, each in a folder named app-…, with screenshots and a review sheet, review.md. Each screen was built from one of two briefs, brief-c-1.md or brief-c-2.md. You are not told how any screen was made. Judge each screen on its own merits, by the same standard, and use the whole 1 to 5 scale. You review them one at a time, in a random order I give you.

To use a running screen, write a JSON file of steps in this folder and run: node browse.mjs <url> <steps.json> <name>
Every run starts from a fresh copy of the page in a real browser. Steps are done in order. Each step is an array:
["mode","dark","compact"]            themes: light, dark. densities: comfortable, compact
["text"]                              print everything on the page as roles, names and text
["shot"] or ["shot","full"]           save a screenshot as <name>-1.png and so on; open it with Read
["click","button","Revoke",0]         click by role and name; the last number picks one when several match
["clickText","some text",0]           click by text
["fill","Work email","a@b.c"]         fill the field with that label
["select","Role","Owner"]             choose in a native select
["press","Tab",5]                     press a key that many times; prints what has focus after each press
["type","hello"]                      type into whatever has focus
["focus"]                             print what has focus
["wait",500]                          wait in milliseconds
A step that cannot be done prints FAILED and the rest continue. FAILED may mean your step was wrong: look at the text and try another way before you conclude that the screen is at fault.

Each screen takes two messages. The first asks only for step 1: the sheet then holds only the "Look" table. The second gives you the rest of the sheet, for steps 2 to 4.
1. Read the brief. Look at every screenshot in the folder, and at the running screen in both themes and both densities. Fill in the "Look" table: a whole number from 1 to 5 in Score, and one or two sentences in Why. Do not change it later.
2. Answer every question under "Questions" after "Answer:", from using the running screen, and tick its box. Really do the keyboard task with Tab, Enter, Space, arrows and Escape, not with clicks. The one exception is m-guesses: leave it empty, you get what you need for it at the end.
3. Settle every row under "Checks to settle by hand" yourself on the running screen. In the last column write "pass: " or "fail: " and then the reason, on one line, without the | character. Judge only what the requirement says. The scorer is a program and may have missed something that is there, or be right. Do not favour either.
4. Under "Could you tell how it was made?", say what you think and why, or that you could not tell.
Keep the sheet's headings, tables and other text exactly as they are. Do not judge a later screen by an earlier one's sheet. Write only in this folder.
