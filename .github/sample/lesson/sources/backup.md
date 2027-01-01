# Copies of a database in use

Sample text, written for the tests of this skill.
A database that nobody has open can be copied like any other file.
While a program writes, a plain copy of the file may be damaged or miss the newest changes.
In the WAL mode the newest changes stand in the log, so the database file alone is not the whole database.
VACUUM INTO writes one whole state into a new file, and other connections go on reading.
The new file must not exist yet, or it has to be empty.
The online backup interface copies page by page and lets others write in between.
A change by another connection makes such a backup start again from the beginning.
