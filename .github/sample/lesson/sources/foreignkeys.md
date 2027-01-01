# Foreign keys

Sample text, written for the tests of this skill.
A foreign key is a column that holds the key of a row in another table.
The table that is pointed to is the parent, the table that points is the child.
A row of the child is refused if its parent does not exist.
An empty value, NULL, is always allowed, unless the column is NOT NULL.
The parent column must be a primary key or have a unique index.

## Switching the check on
The check is off by default and belongs to a connection, not to the file.
It cannot be switched while a transaction is open, the command then does nothing.
Rows that are already there are not looked at when it is switched on.
The command foreign_key_check lists the rows whose parent is missing.

## When a parent is deleted
RESTRICT refuses to delete a parent that still has children.
CASCADE deletes the children together with the parent.
SET NULL empties the column of the children.
Without a word of its own a link has NO ACTION, and the statement fails in the end if a child is left alone.
An index on the column of the child is not required, but without it every deletion of a parent reads the whole child table.
