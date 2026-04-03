Feature: Task frontend

    Scenario: The create task page loads
        When I go to '/tasks/new'
        Then the page should include 'Add a new task to the queue'
