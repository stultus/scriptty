// The words of the guide. HelpModal.svelte shows them one step at a time.
//
// In the text, **bold** is bold and {Cmd+S} is a key. Cmd is written ⌘ on a Mac
// and Ctrl elsewhere.

/** The drawing or the thing to try beside a step. See GuideArt.svelte. */
export type ArtName =
	| 'start'
	| 'write'
	| 'malayalam'
	| 'plan'
	| 'series'
	| 'share'
	| 'safe'
	| 'keys'
	| 'practice'
	| 'mozhi'
	| 'names'
	| 'style'
	| 'find'
	| 'paste'
	| 'palette'
	| 'sidebar'
	| 'cards'
	| 'stages'
	| 'margin'
	| 'calendar'
	| 'bars'
	| 'columns'
	| 'sections'
	| 'files'
	| 'dot'
	| 'fonts'
	| 'toggle';

export interface Step {
	title: string;
	/** Two or three short paragraphs at most */
	text: string[];
	art: ArtName;
	/** Extra facts, folded away until wanted */
	more?: string[];
}
export interface Chapter {
	id: string;
	title: string;
	about: string;
	art: ArtName;
	steps: Step[];
}

export const chapters: Chapter[] = [
	{
		id: 'start',
		title: 'Your first script',
		about: 'Start a film and save it',
		art: 'start',
		steps: [
			{
				title: 'Start a film or a series',
				text: [
					'On the welcome screen, choose **New film** for a single screenplay, or **New series** for a story in episodes.',
					'Everything stays on your computer. There is no account and no cloud.'
				],
				art: 'start',
				more: [
					'{Cmd+N} starts a film and {Cmd+Shift+N} starts a series, from anywhere in the app.',
					'{Cmd+O} opens a script you already have.'
				]
			},
			{
				title: 'Just start typing',
				text: [
					'The first line is a scene heading: where we are, and when. Press {Enter} and write what we see and hear.',
					'When someone speaks, press {Enter} for a new line and {Tab} to make it a character. Scriptty takes care of the capitals and the margins.'
				],
				art: 'write'
			},
			{
				title: 'Do anything from one place',
				text: [
					'Press {Cmd+K} and type what you want: export, settings, or the heading of a scene you want to jump to.',
					'If you remember only one shortcut, make it this one.'
				],
				art: 'palette'
			},
			{
				title: 'Fill in the title page',
				text: [
					'Open **Title page** from the title bar or the File menu to add the title, writer, director and draft.',
					'Choose a layout, a colour and a drawing, or press **Surprise me**. The coloured band is your own script, with a mark for every scene.'
				],
				art: 'sections',
				more: [
					'You can also add a tagline, a registration number, contact details and a footnote.',
					'If one person wrote and directed it, the page says “Written and Directed by”.'
				]
			}
		]
	},
	{
		id: 'write',
		title: 'Writing scenes',
		about: 'Two keys do most of the work',
		art: 'write',
		steps: [
			{
				title: 'Enter moves on, Tab changes',
				text: [
					'A screenplay is made of six kinds of line. {Enter} starts the next one, already the right kind. If you wanted another kind, press {Tab} to change it.',
					'Try it here. Press the keys, or click them.'
				],
				art: 'practice',
				more: [
					'{Shift+Enter} starts a new scene from anywhere.',
					'{Shift+Tab} goes back: to action, from action to a scene heading, or from a parenthetical to dialogue.',
					'{Enter} on an empty character name takes you back to action. {Enter} on an empty dialogue line returns to the character above it.',
					'{Enter} in the middle of an action line splits it in two.'
				]
			},
			{
				title: 'Change a line you already wrote',
				text: [
					'With the cursor in the line, press {Cmd+1} for a scene heading, {Cmd+2} for action, {Cmd+3} for a character or {Cmd+4} for dialogue.',
					'{Cmd+Shift+T} makes it a transition, such as “CUT TO:”.'
				],
				art: 'write',
				more: [
					'The same choices are under **Format** in the menu bar.',
					'{Cmd+Alt+1} to {Cmd+Alt+4} do the same, for Linux desktops that already use the shorter keys.',
					'After a transition, {Enter} continues with action and {Shift+Enter} starts a new scene.',
					'Parentheses are added for you. Type only the direction, such as “whispering”.'
				]
			},
			{
				title: 'Names finish themselves',
				text: [
					'Type two letters of a character’s name and Scriptty offers the names already in your script. Choose with the arrow keys and press {Enter}.',
					'It works in Malayalam too, even before you add the vowel signs.'
				],
				art: 'names',
				more: [
					'രമ finds both രാമൻ and രമേഷ്, because vowel signs are ignored.',
					'Letters from the middle of a name also find it.',
					'{Tab} accepts a name as well. {Escape} closes the list.'
				]
			},
			{
				title: 'Bold, italic and underline',
				text: [
					'Select some words and a small toolbar appears above them. Or use {Cmd+B}, {Cmd+I} and {Cmd+U}.',
					'Your formatting is kept in PDF and Fountain exports.'
				],
				art: 'style'
			},
			{
				title: 'Find and replace',
				text: [
					'{Cmd+F} finds a word. {Cmd+Shift+H} also replaces it, which is handy when a character gets a new name.',
					'**All** changes every match at once, and a single {Cmd+Z} brings them all back.'
				],
				art: 'find',
				more: ['**Aa** tells capitals and small letters apart.']
			},
			{
				title: 'Bring in a draft you typed elsewhere',
				text: [
					'Choose **Paste script** on the welcome screen and drop in plain text. Scriptty works out the headings, names and dialogue.',
					'Anything it is not sure about becomes action, and you can change it like any other line.'
				],
				art: 'paste',
				more: [
					'It looks for INT. and EXT., names in capitals, transitions ending in TO:, and text in brackets.',
					'It also recognises character names written in Malayalam when a colon follows the name.'
				]
			}
		]
	},
	{
		id: 'malayalam',
		title: 'Typing in Malayalam',
		about: 'No keyboard to install',
		art: 'malayalam',
		steps: [
			{
				title: 'Switch with Ctrl and Space',
				text: [
					'Press {Ctrl+Space} to switch between English and Malayalam, even in the middle of a line.',
					'The bottom bar shows **English** or **Malayalam**, so you always know which one is on.'
				],
				art: 'toggle',
				more: [
					'It works everywhere you write: the script, the cards, the story and the search boxes.',
					'Mix the two freely: രമേഷ് Flat ലേക്ക് നടന്നു.'
				]
			},
			{
				title: 'Mozhi: type it as it sounds',
				text: [
					'Type Malayalam words with English letters and they turn into Malayalam as you go. Capitals matter: **n** gives ന and **N** gives ണ.',
					'Try a word here.'
				],
				art: 'mozhi'
			},
			{
				title: 'Already know Inscript?',
				text: [
					'Scriptty also has the Inscript 2 and Inscript 1 layouts. Choose one in **Settings**.',
					'Your choice is remembered for every script you open.'
				],
				art: 'keys'
			},
			{
				title: 'Choose your Malayalam font',
				text: [
					'Pick **Manjari** or **Noto Sans Malayalam** in Settings. The page, the cards and your PDF all follow it.',
					'On screen, English in the script stays in Courier Prime, the standard for screenplays.'
				],
				art: 'fonts',
				more: [
					'You can also change the size of the text on screen. It does not change the PDF.',
					'The fonts travel inside the PDF, so it looks the same on any computer.'
				]
			}
		]
	},
	{
		id: 'plan',
		title: 'Planning the film',
		about: 'From an idea to a shoot plan',
		art: 'plan',
		steps: [
			{
				title: 'Tell the story first',
				text: [
					'The **Story** view takes you from an idea to a synopsis, a treatment and a full narrative. Open it with {Cmd+Shift+L}.',
					'Use as many of the four as you need. Each can go into your PDF.'
				],
				art: 'stages'
			},
			{
				title: 'Move around in the sidebar',
				text: [
					'{Cmd+\\} shows every scene. Click one to go to it. In a film, you can also type in the box to find it.',
					'To move a scene, drag it by its number, or press {Alt+↑} or {Alt+↓}. Everything in the scene moves along.'
				],
				art: 'sidebar',
				more: [
					'The drawings show what the heading says: inside or outside, and the time of day.',
					'{Cmd+Z} undoes a move, and the notes on its card go back too.',
					'{Cmd+Shift+O} shows the scenes before and after the current one, along the bottom.',
					'If you share a film with other writers, Settings lets your part start at any scene number.'
				]
			},
			{
				title: 'See the whole film as cards',
				text: [
					'{Cmd+Shift+K} lays out your script like a storyboard. Click a card to rename the scene or say what happens in it, and drag the drawing to reorder. {Alt+←} and {Alt+→} move it too.',
					'The band on top is the film from start to end. Each scene takes the colour of its time of day.'
				],
				art: 'cards',
				more: [
					'**Compact** shows one line for each scene.',
					'Point at a card to duplicate or delete the scene.'
				]
			},
			{
				title: 'Keep notes beside the page',
				text: [
					'{Cmd+Shift+D} adds a description and notes next to the scene you are in. They are the same ones you see on its card.',
					'{Cmd+Shift+A} hides them when you want only the page.'
				],
				art: 'margin'
			},
			{
				title: 'Get ready for the shoot',
				text: [
					'Every card has room for a shoot date, a location group, extras and notes.',
					'**Group by location** then puts scenes shot at the same place together.'
				],
				art: 'calendar',
				more: [
					'Extras are people who are in the scene but do not speak. Speaking characters are listed for you.',
					'Scenes with a date can be exported as a **Daily shoot list**, grouped by day and place, with lengths in eighths of a page.'
				]
			},
			{
				title: 'Know your script in numbers',
				text: [
					'{Cmd+Shift+I} opens statistics: pages, screen time, who speaks most, which places you need and what is scheduled.',
					'The bars show how the film moves from scene to scene. Click a column in any table to sort it, or save it as CSV for a spreadsheet.'
				],
				art: 'bars',
				more: ['In a series, switch between this episode and the whole series.']
			}
		]
	},
	{
		id: 'series',
		title: 'Making a series',
		about: 'Many episodes, one file',
		art: 'series',
		steps: [
			{
				title: 'One file holds every episode',
				text: [
					'Choose **New series** and give it a title. Scriptty creates the first episode for you.',
					'Each episode has its own script, story, cards and title page. The series shares one title and one font.'
				],
				art: 'series'
			},
			{
				title: 'Move between episodes',
				text: [
					'The sidebar lists the episodes, and each one opens to show its scenes. Click an episode to switch every view to it.',
					'Use the plus button to add one, and drag to change the order.'
				],
				art: 'sidebar',
				more: ['Double-click an episode in the sidebar to rename it.']
			},
			{
				title: 'Watch the season take shape',
				text: [
					'In the **Cards** view, a series opens with its episodes. Write a line about each, and click the status to move it from outline to draft, revision and final.',
					'Open an episode to see its scenes.'
				],
				art: 'series'
			}
		]
	},
	{
		id: 'share',
		title: 'Sharing your work',
		about: 'PDF, Fountain and Final Draft',
		art: 'share',
		steps: [
			{
				title: 'Export exactly what you need',
				text: [
					'Click **Export** and choose what goes in: title page, screenplay, synopsis, treatment, narrative, scene cards or a daily shoot list.',
					'They become one PDF, in that order.'
				],
				art: 'sections',
				more: [
					'You can start each scene on a new page, list the characters under each heading, and add page numbers.',
					'**Scene range** exports only some scenes, such as the ones an actor needs.',
					'For a series, export the open episode or all of them.'
				]
			},
			{
				title: 'Hollywood or Indian layout',
				text: [
					'**Hollywood** is one column down the page. **Indian** puts action on the left and dialogue on the right.',
					'You choose while exporting, so the same script can go out both ways.'
				],
				art: 'columns'
			},
			{
				title: 'Send it to other writing apps',
				text: [
					'Export as **Fountain** to work with someone who uses Highland, Beat, WriterDuet, Slugline or Fade In. Your descriptions and notes go along.',
					'**Plain text** is there for everything else.'
				],
				art: 'files',
				more: ['A series can be saved as one Fountain file for each episode.']
			},
			{
				title: 'Open Fountain and Final Draft files',
				text: [
					'**Import screenplay** in the File menu opens .fountain and .fdx files, as a new film or as an episode of the open series.',
					'The original file is never changed. Your first save asks for a new place.'
				],
				art: 'files',
				more: [
					'{Cmd+O} opens these files too.',
					'In a Fountain file, a Malayalam character name needs an @ before it. Without one it comes in as action, and Scriptty warns you.',
					'Two people speaking at once become one after the other.',
					'Revision marks, locked scene numbers, script notes, headers and footers from Final Draft are left out. A message after the import tells you what changed.'
				]
			}
		]
	},
	{
		id: 'safe',
		title: 'Keeping it safe',
		about: 'Saving and getting work back',
		art: 'safe',
		steps: [
			{
				title: 'Yellow means not saved yet',
				text: [
					'A yellow dot beside the title tells you there are changes to save. Press {Cmd+S}.',
					'If you close a script with unsaved changes, Scriptty asks first.'
				],
				art: 'dot',
				more: ['{Cmd+Shift+S} saves a copy under a new name.']
			},
			{
				title: 'If the power goes out',
				text: [
					'Once a script has been saved for the first time, Scriptty keeps a recovery copy whenever you pause for about 15 seconds.',
					'If the computer stops suddenly, open the script again and Scriptty offers to bring that work back.'
				],
				art: 'safe',
				more: ['A new script has no recovery copy until its first save, so save early.']
			}
		]
	}
];

export interface Shortcut {
	keys: string;
	does: string;
}
export const shortcuts: { group: string; items: Shortcut[] }[] = [
	{
		group: 'Writing',
		items: [
			{ keys: 'Enter', does: 'Next line' },
			{ keys: 'Tab', does: 'Change the kind of line' },
			{ keys: 'Shift+Tab', does: 'Change it back' },
			{ keys: 'Shift+Enter', does: 'New scene heading' },
			{ keys: 'Cmd+1', does: 'Scene heading' },
			{ keys: 'Cmd+2', does: 'Action' },
			{ keys: 'Cmd+3', does: 'Character' },
			{ keys: 'Cmd+4', does: 'Dialogue' },
			{ keys: 'Cmd+5', does: 'Parenthetical' },
			{ keys: 'Cmd+Shift+T', does: 'Transition' },
			{ keys: 'Ctrl+Space', does: 'English or Malayalam' }
		]
	},
	{
		group: 'Views',
		items: [
			{ keys: 'Cmd+K', does: 'Commands' },
			{ keys: 'Cmd+\\', does: 'Sidebar' },
			{ keys: 'Cmd+,', does: 'Settings' },
			{ keys: 'Cmd+Shift+J', does: 'Writing' },
			{ keys: 'Cmd+Shift+K', does: 'Cards' },
			{ keys: 'Cmd+Shift+L', does: 'Story' },
			{ keys: 'Cmd+Shift+I', does: 'Statistics' },
			{ keys: 'Cmd+Shift+O', does: 'Outline strip' },
			{ keys: 'Cmd+Shift+A', does: 'Show or hide notes' },
			{ keys: 'Cmd+Shift+D', does: 'Add notes to this scene' },
			{ keys: 'Escape', does: 'Close a window' }
		]
	},
	{
		group: 'File',
		items: [
			{ keys: 'Cmd+N', does: 'New film' },
			{ keys: 'Cmd+Shift+N', does: 'New series' },
			{ keys: 'Cmd+O', does: 'Open' },
			{ keys: 'Cmd+S', does: 'Save' },
			{ keys: 'Cmd+Shift+S', does: 'Save as' },
			{ keys: 'Cmd+Shift+E', does: 'Export' },
			{ keys: 'Cmd+W', does: 'Close the script' }
		]
	},
	{
		group: 'Editing',
		items: [
			{ keys: 'Cmd+B', does: 'Bold' },
			{ keys: 'Cmd+I', does: 'Italic' },
			{ keys: 'Cmd+U', does: 'Underline' },
			{ keys: 'Cmd+Z', does: 'Undo' },
			{ keys: 'Cmd+Shift+Z', does: 'Redo' },
			{ keys: 'Cmd+F', does: 'Find' },
			{ keys: 'Cmd+Shift+H', does: 'Find and replace' }
		]
	}
];
