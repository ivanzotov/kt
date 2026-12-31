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
