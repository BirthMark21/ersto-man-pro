--Q1
-- Student Table
DROP TABLE IF EXISTS Student CASCADE;
CREATE TABLE Student (
    ID VARCHAR(3) PRIMARY KEY,
    Name VARCHAR(50) NOT NULL,
    Marks INT NOT NULL CHECK (Marks >= 0 AND Marks <= 100)
);

-- Grades Table
DROP TABLE IF EXISTS Grades CASCADE;
CREATE TABLE Grades (
    Grade INT PRIMARY KEY,
    Min_mark INT NOT NULL,
    Max_mark INT NOT NULL,
    CHECK (Min_mark >= 0 AND Max_mark <= 100 AND Min_mark <= Max_mark)
);



-- Insert Student data
INSERT INTO Student (ID, Name, Marks) VALUES
('001', 'Student1', 88),
('002', 'Student2', 56),
('003', 'Student3', 98),
('004', 'Student4', 74),
('005', 'Student5', 81),
('006', 'Student6', 65),
('007', 'Student7', 54);

-- Insert Grades data
INSERT INTO Grades (Grade, Min_mark, Max_mark) VALUES
(1, 0, 9),
(2, 10, 19),
(3, 20, 29),
(4, 30, 39),
(5, 40, 49),
(6, 50, 59),
(7, 60, 69),
(8, 70, 79),
(9, 80, 89),
(10, 90, 100);


--- Solution Query Q1

SELECT 
    CASE 
        WHEN g.Grade < 8 THEN 'NULL' 
        ELSE s.Name 
    END AS Name,
    g.Grade,
    s.Marks
FROM Student s
JOIN Grades g 
    ON s.Marks BETWEEN g.Min_mark AND g.Max_mark
ORDER BY 
    g.Grade DESC,
    -- Primary Sort for High Grades: Name Alphabetical
    CASE WHEN g.Grade >= 8 THEN s.Name END ASC,
    -- Primary Sort for Low Grades: Marks Ascending
    CASE WHEN g.Grade < 8 THEN s.Marks END ASC;




---Q2
DROP TABLE IF EXISTS Projects CASCADE;
CREATE TABLE Projects (
    Task_ID INT PRIMARY KEY,
    Start_Date DATE NOT NULL,
    End_Date DATE NOT NULL,
    CHECK (End_Date = Start_Date + INTERVAL '1 day')
);



INSERT INTO Projects (Task_ID, Start_Date, End_Date) VALUES
(1, '2015-10-01', '2015-10-02'),
(2, '2015-10-02', '2015-10-03'),
(3, '2015-10-03', '2015-10-04'),
(4, '2015-10-13', '2015-10-14'),
(5, '2015-10-14', '2015-10-15'),
(6, '2015-10-28', '2015-10-29'),
(7, '2015-10-30', '2015-10-31');


--- Solution Query Q2
SELECT
    Start_Date,
    MIN(End_Date) AS End_Date
FROM
    /* Subquery 1: Find dates that are truly the START of a project */
    (SELECT Start_Date FROM Projects WHERE Start_Date NOT IN (SELECT End_Date FROM Projects)) AS S,
    /* Subquery 2: Find dates that are truly the END of a project */
    (SELECT End_Date FROM Projects WHERE End_Date NOT IN (SELECT Start_Date FROM Projects)) AS E
/* Match Start dates with End dates that come after them */
WHERE Start_Date < End_Date
GROUP BY Start_Date
ORDER BY 
    /* Order by duration (ascending) */
    (MIN(End_Date) - Start_Date) ASC,
    /* Then by start date */
    Start_Date ASC;



----- Solution Query Q3

CREATE OR REPLACE FUNCTION get_customers(
    sort_direction VARCHAR(4) DEFAULT 'ASC'
)
RETURNS TABLE(customer_name VARCHAR(50))
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
    v_sort VARCHAR(4);
BEGIN
    -- Normalize and validate input
    v_sort := UPPER(TRIM(sort_direction));

    IF v_sort NOT IN ('ASC', 'DESC') THEN
        RAISE EXCEPTION 'Invalid sort direction. Must be ASC or DESC. Got: %', sort_direction;
    END IF;

    -- Use NOT EXISTS instead of NOT IN (better performance and NULL handling)
    IF v_sort = 'ASC' THEN
        RETURN QUERY
        SELECT c.name
        FROM Customers c
        WHERE c.is_deleted = 0
        AND NOT EXISTS (
            SELECT 1 
            FROM OtherData o 
            WHERE o.c_id = c.id
        )
        ORDER BY c.name ASC;
    ELSE
        RETURN QUERY
        SELECT c.name
        FROM Customers c
        WHERE c.is_deleted = 0
        AND NOT EXISTS (
            SELECT 1 
            FROM OtherData o 
            WHERE o.c_id = c.id
        )
        ORDER BY c.name DESC;
    END IF;
END;
$$;

-- For ascending order
SELECT * FROM get_customers('ASC');

-- For descending order
SELECT * FROM get_customers('DESC');




-- Q4 


DROP TABLE IF EXISTS Employee CASCADE;
CREATE TABLE Employee (
    Id VARCHAR(3) PRIMARY KEY,
    Name VARCHAR(50) NOT NULL,
    Gender VARCHAR(10),
    Salary INT NOT NULL CHECK (Salary >= 0),
    City VARCHAR(50),
    Age INT CHECK (Age >= 0 AND Age <= 150)
);


INSERT INTO Employee (Id, Name, Gender, Salary, City, Age) VALUES
('001', 'Emp1', '1212', 55000, '98', 35),
('002', 'Emp2', '1212', 35000, '92', 98),
('003', 'Emp3', '1213', 60000, '95', 29),
('004', 'Emp4', '1214', 55000, '91', 45),
('005', 'Emp5', '1213', 65412, '95', 32);

--- Solution Query for Q4 


WITH RankedSalaries AS (
    SELECT 
        Salary,
        DENSE_RANK() OVER (ORDER BY Salary DESC) as Rank
    FROM Employee
)
SELECT DISTINCT Salary
FROM RankedSalaries
WHERE Rank = 4;




---Q5 

/* 
1. High-Level Purpose

The T-SQL script calculates a Cumulative Running Total (also known as a generic running sum) of order quantities
for each customer. Ititerates through the data row-by-row to accumulate the quantity, resetting the count whenever the
Customer ID changes.
2. Technical Breakdown

The script achieves this using a procedural approach (Cursor) rather than a set-based approach.
Initialization Phase:
It creates a table variable @Resultto temporarily store the final output.
It declares a CURSOR (Fast_Forward)to read data from Sales.CustOrders.
Crucially,the cursor sorts the data by custid and ordermonth to ensure the running total is calculated in the correct
chronological order.

Processing Logic (The Loop):

The scriptiterates through every single row using a WHILE loop.
Customer Check: It compares the current row's custid againstthe previous row's (@prvcustid).
Reset Logic: Ifthe customer has changed,the running total variable (@runqty) is resetto 0.
Accumulation: For every row, it adds the current qty to the @runqty (SET @runqty = @runqty + @qty).
Storage: The calculated row is inserted into the @Resulttable.

Final Output:
The cursor is closed and deallocated to free resources.
The script selects the final data from @Result, converting the ordermonth to a specific string format(YYYY-MM).
*/
