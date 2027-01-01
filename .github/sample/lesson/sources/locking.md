# Locks and the write-ahead log

Sample text, written for the tests of this skill.
A transaction takes effect as a whole or not at all, also after a loss of power.
Only one connection at a time may write to a database.
A second writer gets the error SQLITE_BUSY, unless it waits.
The busy timeout says for how many milliseconds a connection waits.
In the WAL mode readers do not stop a writer, and a writer does not stop readers.
The mode is kept in the file, so it is set only once.
With synchronous set to OFF a loss of power can damage the file.
All connections that use the WAL mode must be on the same computer.

## The way of a change
A change is added to the end of the log, a second file beside the database.
The database file stays as it was until a checkpoint.
A reader looks into the log first and then into the database file.
A reader keeps to the state it has seen at its start, even if new changes arrive.

## Checkpoints
A checkpoint copies the changes from the log into the database file.
It runs by itself when the log has reached 1000 pages.
The setting wal_autocheckpoint changes this number.
A checkpoint cannot go past a state that a reader still needs.
A reader that never ends lets the log grow without a limit.
The command wal_checkpoint starts one by hand, with TRUNCATE the log is empty afterwards.
When the last connection closes, the log is copied and removed.
