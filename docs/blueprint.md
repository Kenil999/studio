# **App Name**: Text2PDF

## Core Features:

- Content Input & Management: Provide a rich text area for user input (plain text or markdown), alongside dedicated fields for document title, subject, and desired PDF filename. Includes paste functionality via clipboard API and content clearing.
- Multi-Phase Markdown Parser: Implement a deterministic, multi-phase parsing pipeline to convert raw text (with or without markdown syntax) into richly formatted HTML, handling block-level elements, inline formatting, smart typography, and code extraction/restoration.
- Dynamic Document Preview: Render the parsed HTML content in a live preview pane, styled as a 'floating page' with customizable settings for A4/A5 page geometry and adjustable font sizes (Small, Medium, Large) which update instantly.
- Client-Side PDF Export: Initiate the browser's native 'Print to PDF' dialog, dynamically setting the suggested PDF filename and applying print-specific CSS optimizations (e.g., margins, page breaks, density) while hiding all application UI.
- User Preference Persistence: Save user selections for page size (A4/A5) and font density (Small, Medium, Large) to localStorage, restoring these preferences upon application load to maintain consistent user experience.
- Responsive UI & Interactive Controls: Provide toggle buttons for page size and font density, 'Format & Preview' and 'Clear All' action buttons, and display loading/error states. Ensure the UI is fully responsive and interactive elements have appropriate feedback and accessibility.

## Style Guidelines:

- UI Environmental Background: A near-black, immersive tone to evoke a dimly lit writing desk, using the hex color #0D0D0D.
- UI Surface Elements: Very dark gray for inputs, cards, and panels, ensuring readability and contrast with the background, using the hex color #1A1A1A.
- UI Accent/Emphasis: A warm gold color for active states, primary actions, and key visual anchors, providing visual distinction, using the hex color #D4A574.
- Document Page Background: A warm ivory cream to create the feel of a physical page floating on the dark UI surface, using the hex color #FFFDF7.
- Document Body Text: A dark, yet not pure black, tone for primary text content to ensure readability on the warm ivory background, using the hex color #2D2D2D.
- Document Body Text Font: 'Crimson Pro', Georgia, 'Times New Roman', serif, providing an authoritative, readable, and academic feel. Note: currently only Google Fonts are supported.
- Headings & UI Font: 'Source Sans 3', 'Segoe UI', Arial, Helvetica, sans-serif, for clear hierarchy and a modern, professional application interface. Note: currently only Google Fonts are supported.
- Code Font: 'JetBrains Mono', Consolas, Monaco, 'Courier New', monospace, for clear, distinctive display of code snippets. Note: currently only Google Fonts are supported.
- Utilize clean and crisp icons, such as a clipboard icon (📋) for the paste function, to maintain a scientific aesthetic and intuitive user interaction.
- Main application container is centered with a max-width (e.g., 800px on large screens) and stacks elements vertically on narrow viewports for responsive design. The document preview renders as a 'page' with specific dimensions and asymmetric padding for an academic look.
- Implement smooth transitions (approximately 200ms) for hover, active, and focus states of interactive elements, along with a pure CSS-animated spinner for loading indicators to enhance user experience.