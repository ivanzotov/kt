# How rows are found

Sample text, written for the tests of this skill.
Without an index a search reads every row of the table, from the first to the last.
An index is a sorted copy of some columns, and every entry leads to its row.
In a sorted list a value is found with a few steps, however long the table is.
The command EXPLAIN QUERY PLAN tells how a query would be answered, without running it.
SCAN means that all rows are read, SEARCH means that only some of them are.

## Which index a query can use
An index with several columns is sorted by the first one, then by the second one.
A condition on the second column alone cannot search in it.
A function around the column hides the index, because the index holds the plain value.
An index on an expression holds the result of the function and can be used for it.
If all the columns a query needs are in the index, the table is not read at all.
An INTEGER PRIMARY KEY needs no index, the table itself is sorted by it.
A UNIQUE column has an index already, the library makes it by itself.

## What an index costs
Every index takes room in the file.
Every INSERT and DELETE has to change all indexes of the table too.
The command ANALYZE counts how the values are spread, and later choices rest on these numbers.
