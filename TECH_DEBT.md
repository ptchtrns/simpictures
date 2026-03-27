### Tech debt

This document lists all current maintenance problems of this codebase.

- Migration from actions to api routes is in progress.
- Api returns may not be fully standardized across the app.
- React query is not implemented in all places yet.
- Consistent usage of arrow functions and normal functions should be figured out.
- "lib" folder should be organization should be sorted out, functions should be renamed and reorganized in a clear and consistent way.
- Fetched data may not comply with types (e.g. picture id is not a number when fetched from the database, when pgPictures requires it to be one).
- "pfp" should be referenced as "avatar" everywhere at some point in the future, because it is a better naming.
- Move all request and response types to request.ts and response.ts.
- Multiple TODOs in the codebase.
- Try catch patterns are a mess. This could probably be fixed by having different error classes for different errors, and returning the errors in the catch block.
