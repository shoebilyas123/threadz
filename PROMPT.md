Your job is build an AI application named as BrainStormer.

# Brainstormer Definition

Brainstormer is an AI application that thinks with you. Many a times have I noticed that while writing notes or drafting an article, we often make mistakes, misleading statements, wrong assumptions, and write facts that are not true. Brainstormer is an application that analyzes your paragraphs while you write and then adds helpful comments to make your notes and writings more fact-true and well-written.

# Features

- Login with Google or use your email verification sign in.
- Create folders. Folders contain notes.
- Create Bundles. Bundles group folders.
- USP - at every set interval of time, there's an AI analysis from the last checkpoint, initially set to index 0, and AI adds fact checks, suggestions, points out wrong assumptions and misleading statements.
- Users can connect their own cloud or local LLM instead of using Brainstormer's subscription.

# Basic Info

- Iteration Name: V0.0.1

# Basic Technical Stack

- Back-end is written in Nest.JS and the front-end is written in ReactJS and ElectronJS. The app is a downloadable DMG file made for macOS. Windows is not scoped for the first iteration.
- The UI structure is defined strictly in UI-Guidelines.md within the same directory.
- We use TypeSCript
- Huskt for pre-commit checks and hooks
- Postgres as our DB
- Docker for containerized environment.
- Everything runs inside docker, even our local develpoment. So that our local is a clean replica of prod.
- We will be using vitest as our test library since we must be using vite for ReactJS.
- For UI we will use dark mode. And the theme colour is going to be sky blue.
- We must use a consistent design system across. So take my UI references (attached in the UI Refs section) and use them as inspiration instead of copy pasting their components.
- We use shadcn as our component library.
- Use Jakarta Sans text.

# Notes Page - Story

## Product Design

- The canvas for writing is a focused minimalist canvas to prevent distractions
- The page is 50% of width central from left and right.
- The left and right content is there for AI to add comments.
- The entire text is markdown (mdx).
- It supports dragging and dropping images.
- There is a toolbar at the bottom
  - - icon to add new elements. Supports all markdown(mdx) supported elements
  - AI Control Elements
    - Review Interval - free number input - after how many seconds the AI takes the content and sends to back-end for analysis. - Turned off i automatic review is turned off
    - Automatic Review
    - Manual Review - if turned on, the user selects a text not more than 256 words and a dropdown occurs once we select a text. The dropdown has one option - Review Now, this performs the Review action. It also has Ask AI option where the user can enter an input for the selected text and the LLM returns an output based on the user's input instead of just reviewing the text. It still outputs it as a 'Review' comment on the either of the empty sides between the page and viewport/
    - Between Manual and Automatic there's toggle button to switch between them.
    - Review Types a Checkbox - Defines what types of comments LLM outputs
      - Option 1 - Fact check
      - Option 2 - Misleading Comments
      - Option 3 - Wrong Assumptions
      - Option 4 - Suggestions
- The Review is just a comment from the LLM that is the result of analysing the given text. It groups the result text by review type so it's readable. Splits each group text into proper bullet points.
- When the LLM is analysing our text, we highlight that text with a soft sky blue highlight.
- During the automated analysis, we just select all the text within the interval irrespective of how long it is. We only cap the limit to 256 words during manual text selection.
- It is worth considering how word count should feed into the subscription cost.
- If a person is using their own custom LLM, there's no 256 word limit since there's no cost on our end.

## Technical Architecture

- Use a front-end library for building this notes markdown page.

# Sidebar

- Same dark UI.
- At the top we have the product name.
- Then we have a plus icon at the right near the sidebar edge that opens up a dropdown for New Note, New Folder, New Bundle
- When we click this we have to enter name in exactly the same UI like when we create a new file or folder.
- A bundle can only contain notes. A folder can contain both notes and folders.

# Subscription

- 5 dollars a month or 48 dollars a year.
- Can you please do an esimate of how the subscription should be handled. Let's say we have 1000 users a month. Each user sending 100 analysis messages per day. If possible try to estimate real numbers since no one knows about this product. However, we don't know how much traction we will get. I don't want to overprice this and keep it as cheap as possible especially for the indian audience.
- Internally we will also need to use a some good LLM model to perform text analysis.
- Initially we give 30 free 'reviews'. so the user can review

# Authentication Flow

- Login with Google. Else we have login with email with an OTP.
- The first login leads to a user account setup. We only need to setup user's name in the account setup and an option user's photo.
- We should use azure blob storage for storing images.

# Code Guidelines

- Read UI-Guidelines.md for codebase structure and follow it strictly. There must not be any deviation from it.
- Don't add unnecessary optimizations. Follow the KISS principle: Keep It Simple Stupid
- Follow the existing code conventions and good practices
- Don't duplicate variables or functions unless needed and make use of the shared UI, types and interfaces where possible
- Use native JS/TS functions as much as possible instead of re-writing logic from scratch specially with math and string manipulations.
- Never make any assumptions.
- Always come back to me with unresolved questions until all unanswered questions are answered.
- Implement the plan in phases
- Don't add comments at all except for any new function you add add only relevant non-verbose comments defining the function - description, params, and returns for jsdoc. The description must be readable and short.
- Once we are done with finalising the implementation plan wait for me to change LLM configuration.
