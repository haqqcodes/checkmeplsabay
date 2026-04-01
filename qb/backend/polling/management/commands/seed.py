from datetime import timedelta
from random import choice, randint, sample, shuffle

from django.apps import apps
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone
from faker import Faker

from polling.models import (
    Answer,
    FriendRequest,
    Game,
    MultipleChoiceQuestion,
    Participant,
    PollAnswer,
    PollQuestion,
    Quiz,
    TypeAnswerQuestion,
    User,
)




QUIZ_BLUEPRINTS = [
    {
        "title": "GCSE Computer Science: Python Basics",
        "description": "Variables, input, output, conditions, loops, and simple Python syntax.",
        "tags": ["python", "syntax", "debugging"],
        "bank_key": "python_basics",
    },
    {
        "title": "GCSE Computer Science: Boolean Logic",
        "description": "Boolean expressions, logic gates, truth values, and simple conditions.",
        "tags": ["logic", "boolean", "syntax"],
        "bank_key": "boolean_logic",
    },
    {
        "title": "A Level Computer Science: Searching and Sorting",
        "description": "Linear search, binary search, bubble sort, merge sort, and algorithm choice.",
        "tags": ["algorithms", "sorting", "searching"],
        "bank_key": "searching_sorting",
    },
    {
        "title": "A Level Computer Science: Algorithms and Complexity",
        "description": "Big-O notation, efficiency, and reasoning about algorithm performance.",
        "tags": ["algorithms", "complexity", "debugging"],
        "bank_key": "algorithms_complexity",
    },
    {
        "title": "A Level Computer Science: Recursion and Trees",
        "description": "Recursive thinking, tree terminology, and tracing recursive functions.",
        "tags": ["recursion", "trees", "algorithms"],
        "bank_key": "recursion_trees",
    },
    {
        "title": "A Level Computer Science: Data Structures in Python",
        "description": "Lists, stacks, queues, dictionaries, and choosing suitable structures.",
        "tags": ["data-structures", "python", "algorithms"],
        "bank_key": "data_structures",
    },
    {
        "title": "A Level Computer Science: Networking and the Internet",
        "description": "DNS, HTTP, IP addressing, protocols, LAN/WAN, and packet switching.",
        "tags": ["networks", "internet", "protocols"],
        "bank_key": "networking",
    },
    {
        "title": "Python Challenge Set: Tracing Code and Debugging",
        "description": "Trace code, predict outputs, identify errors, and debug simple programs.",
        "tags": ["python", "debugging", "output-tracing"],
        "bank_key": "tracing_debugging",
    },
]


TAG_NAMES = [
    "python",
    "java",
    "algorithms",
    "data-structures",
    "recursion",
    "sorting",
    "searching",
    "graphs",
    "trees",
    "oop",
    "debugging",
    "syntax",
    "output-tracing",
    "complexity",
    "logic",
    "boolean",
    "networks",
    "internet",
    "protocols",
]


CS_QUESTION_BANK = {
    "python_basics": {
        "mcq": [
            {
                "question_text": "Which of the following is a valid Python variable name?",
                "options": ["2score", "class", "student_name", "first-name"],
                "correct_index": 2,
            },
            {
                "question_text": "What does input() return in Python?",
                "options": ["An integer", "A string", "A boolean", "Nothing"],
                "correct_index": 1,
            },
            {
                "question_text": "Which operator is used for integer division in Python?",
                "options": ["/", "//", "%", "**"],
                "correct_index": 1,
            },
            {
                "question_text": "What is printed by print(len('computer'))?",
                "options": ["7", "8", "9", "Error"],
                "correct_index": 1,
            },
        ],
        "poll": [
            {
                "question_text": "Which Python topic do you find hardest?",
                "options": ["Loops", "Functions", "Lists", "Conditions"],
            }
        ],
        "type_answer": [
            {
                "question_text": "What keyword is used to define a function in Python?",
                "correct_answers": ["def"],
            },
            {
                "question_text": "What function is commonly used to display output in Python?",
                "correct_answers": ["print"],
            },
        ],
        "code": [
            {
                "question_text": "What is the output of this code?",
                "language": "python",
                "analysis_type": "output",
                "code_snippet": "x = 4\ny = 2\nprint(x // y + 3)",
                "answers": ["2", "4", "5", "7"],
                "correct_index": 2,
            },
            {
                "question_text": "What is the output of this code?",
                "language": "python",
                "analysis_type": "output",
                "code_snippet": "name = 'Sam'\nprint(name[0])",
                "answers": ["S", "a", "Sam", "Error"],
                "correct_index": 0,
            },
        ],
        "drag_drop": [
            {
                "question_text": "Arrange this Python function in the correct order.",
                "blocks": [
                    "def greet(name):",
                    "    message = 'Hello ' + name",
                    "    return message",
                    "print(greet('Sam'))",
                ],
            }
        ],
    },
    "boolean_logic": {
        "mcq": [
            {
                "question_text": "What is the result of True AND False?",
                "options": ["True", "False", "1", "Error"],
                "correct_index": 1,
            },
            {
                "question_text": "Which logic gate outputs True only when both inputs are True?",
                "options": ["OR", "NOT", "AND", "XOR"],
                "correct_index": 2,
            },
            {
                "question_text": "What is the result of NOT True?",
                "options": ["True", "False", "0", "1"],
                "correct_index": 1,
            },
            {
                "question_text": "Which operator is used for equality comparison in Python?",
                "options": ["=", "==", "!=", "<>"],
                "correct_index": 1,
            },
        ],
        "poll": [
            {
                "question_text": "Which part of logic do you find hardest?",
                "options": ["Truth tables", "Logic gates", "Boolean expressions", "Conditions in code"],
            }
        ],
        "type_answer": [
            {
                "question_text": "What logic gate reverses its input?",
                "correct_answers": ["not", "NOT"],
            }
        ],
        "code": [
            {
                "question_text": "What is printed by this code?",
                "language": "python",
                "analysis_type": "output",
                "code_snippet": "x = 5\nprint(x > 3 and x < 10)",
                "answers": ["True", "False", "5", "Error"],
                "correct_index": 0,
            }
        ],
        "drag_drop": [
            {
                "question_text": "Arrange the steps for evaluating a boolean expression.",
                "blocks": [
                    "Read the values of the variables",
                    "Evaluate each comparison",
                    "Apply NOT if present",
                    "Apply AND / OR to get the final result",
                ],
            }
        ],
    },
    "searching_sorting": {
        "mcq": [
            {
                "question_text": "Why must binary search use a sorted list?",
                "options": [
                    "Because it only works with integers",
                    "Because it repeatedly splits the ordered range in half",
                    "Because it compares every item one by one",
                    "Because it uses recursion only",
                ],
                "correct_index": 1,
            },
            {
                "question_text": "Which algorithm repeatedly compares adjacent items and swaps them if needed?",
                "options": ["Merge sort", "Bubble sort", "Binary search", "Linear search"],
                "correct_index": 1,
            },
            {
                "question_text": "What is the worst-case time complexity of linear search?",
                "options": ["O(1)", "O(log n)", "O(n)", "O(n^2)"],
                "correct_index": 2,
            },
            {
                "question_text": "Which search algorithm is usually faster on a sorted list?",
                "options": ["Linear search", "Binary search", "Bubble sort", "Selection sort"],
                "correct_index": 1,
            },
        ],
        "poll": [
            {
                "question_text": "Which algorithm do you find hardest to understand?",
                "options": ["Binary search", "Bubble sort", "Merge sort", "Linear search"],
            }
        ],
        "type_answer": [
            {
                "question_text": "What is the name of the search algorithm that halves the search space each step?",
                "correct_answers": ["binary search"],
            }
        ],
        "code": [
            {
                "question_text": "What is the time complexity of this code?",
                "language": "python",
                "analysis_type": "complexity",
                "code_snippet": "for i in range(n):\n    print(i)",
                "answers": ["O(1)", "O(log n)", "O(n)", "O(n^2)"],
                "correct_index": 2,
            },
            {
                "question_text": "How many swaps are made in one full pass of bubble sort on [3, 2, 1]?",
                "language": "python",
                "analysis_type": "output",
                "code_snippet": "arr = [3, 2, 1]\n# one full bubble sort pass",
                "answers": ["0", "1", "2", "3"],
                "correct_index": 2,
            },
        ],
        "drag_drop": [
            {
                "question_text": "Arrange the main steps of linear search.",
                "blocks": [
                    "Start at the first item",
                    "Compare the current item to the target",
                    "If it matches, stop",
                    "Otherwise move to the next item",
                ],
            },
            {
                "question_text": "Arrange the logic of binary search.",
                "blocks": [
                    "Set low and high boundaries",
                    "Find the middle position",
                    "Compare the middle value to the target",
                    "Move low or high and repeat if needed",
                ],
            },
        ],
    },
    "algorithms_complexity": {
        "mcq": [
            {
                "question_text": "Which complexity usually grows fastest as n becomes very large?",
                "options": ["O(log n)", "O(n)", "O(n log n)", "O(n^2)"],
                "correct_index": 3,
            },
            {
                "question_text": "What does Big-O notation mainly describe?",
                "options": [
                    "The exact running time in seconds",
                    "How performance grows as input size grows",
                    "Only memory usage",
                    "Only the best-case scenario",
                ],
                "correct_index": 1,
            },
            {
                "question_text": "A nested loop over n items and n items is usually:",
                "options": ["O(1)", "O(log n)", "O(n)", "O(n^2)"],
                "correct_index": 3,
            },
            {
                "question_text": "Which is generally more efficient for large sorted datasets?",
                "options": ["Linear search", "Binary search", "Bubble sort", "Selection sort"],
                "correct_index": 1,
            },
        ],
        "poll": [
            {
                "question_text": "Which complexity notation feels least intuitive?",
                "options": ["O(1)", "O(log n)", "O(n log n)", "O(n^2)"],
            }
        ],
        "type_answer": [
            {
                "question_text": "What is the usual complexity of a single loop over n items?",
                "correct_answers": ["O(n)", "o(n)"],
            }
        ],
        "code": [
            {
                "question_text": "What is the time complexity of this code?",
                "language": "python",
                "analysis_type": "complexity",
                "code_snippet": "for i in range(n):\n    for j in range(n):\n        print(i, j)",
                "answers": ["O(n)", "O(log n)", "O(n^2)", "O(n^3)"],
                "correct_index": 2,
            },
            {
                "question_text": "Which complexity best describes this code?",
                "language": "python",
                "analysis_type": "complexity",
                "code_snippet": "x = arr[0]\nprint(x)",
                "answers": ["O(1)", "O(log n)", "O(n)", "O(n^2)"],
                "correct_index": 0,
            },
        ],
        "drag_drop": [
            {
                "question_text": "Arrange the reasoning steps for analysing an algorithm's complexity.",
                "blocks": [
                    "Identify the loops or repeated operations",
                    "Count how many times each part runs",
                    "Ignore constant factors",
                    "Write the final growth rate using Big-O",
                ],
            }
        ],
    },
    "recursion_trees": {
        "mcq": [
            {
                "question_text": "What is the base case in recursion?",
                "options": [
                    "The line that calls the function again",
                    "The condition that stops recursive calls",
                    "The largest input value",
                    "The first line in the program",
                ],
                "correct_index": 1,
            },
            {
                "question_text": "In a tree, which node has no children?",
                "options": ["Root", "Parent", "Leaf", "Branch"],
                "correct_index": 2,
            },
            {
                "question_text": "What is the root of a tree?",
                "options": [
                    "Any node with one child",
                    "The top-most starting node",
                    "A node with no parent and no child",
                    "The deepest node",
                ],
                "correct_index": 1,
            },
            {
                "question_text": "Why is a base case necessary in recursion?",
                "options": [
                    "To make code run slower",
                    "To avoid infinite recursive calls",
                    "To sort the data",
                    "To create a loop",
                ],
                "correct_index": 1,
            },
        ],
        "poll": [
            {
                "question_text": "Which part of recursion do you struggle with most?",
                "options": ["Base cases", "Recursive calls", "Tracing", "Tree diagrams"],
            }
        ],
        "type_answer": [
            {
                "question_text": "What do we call a node in a tree with no children?",
                "correct_answers": ["leaf", "leaf node"],
            }
        ],
        "code": [
            {
                "question_text": "What is the output of this code?",
                "language": "python",
                "analysis_type": "output",
                "code_snippet": "def f(n):\n    if n == 1:\n        return 1\n    return n + f(n - 1)\n\nprint(f(3))",
                "answers": ["3", "5", "6", "7"],
                "correct_index": 2,
            },
            {
                "question_text": "Why does this recursive function stop?",
                "language": "python",
                "analysis_type": "output",
                "code_snippet": "def count(n):\n    if n == 0:\n        return\n    count(n - 1)",
                "answers": [
                    "Because of the base case n == 0",
                    "Because Python stops after 3 calls",
                    "Because count is a loop",
                    "Because n increases",
                ],
                "correct_index": 0,
            },
        ],
        "drag_drop": [
            {
                "question_text": "Arrange the general structure of a recursive function.",
                "blocks": [
                    "Define the function",
                    "Check the base case",
                    "Return the simple result if base case is met",
                    "Otherwise call the function again with a smaller problem",
                ],
            }
        ],
    },
    "data_structures": {
        "mcq": [
            {
                "question_text": "Which data structure uses LIFO order?",
                "options": ["Queue", "Stack", "Dictionary", "Graph"],
                "correct_index": 1,
            },
            {
                "question_text": "Which data structure uses FIFO order?",
                "options": ["Stack", "Queue", "Heap", "Set"],
                "correct_index": 1,
            },
            {
                "question_text": "Which Python structure stores key-value pairs?",
                "options": ["List", "Tuple", "Dictionary", "String"],
                "correct_index": 2,
            },
            {
                "question_text": "Which structure is best for checking whether a username maps to a score quickly?",
                "options": ["Dictionary", "Queue", "Stack", "Tree drawn on paper"],
                "correct_index": 0,
            },
        ],
        "poll": [
            {
                "question_text": "Which data structure feels least intuitive?",
                "options": ["Stack", "Queue", "Dictionary", "Tree"],
            }
        ],
        "type_answer": [
            {
                "question_text": "What data structure would you use for key-value pairs in Python?",
                "correct_answers": ["dictionary", "dict"],
            }
        ],
        "code": [
            {
                "question_text": "What is printed by this code?",
                "language": "python",
                "analysis_type": "output",
                "code_snippet": "stack = [1, 2]\nstack.append(3)\nprint(stack.pop())",
                "answers": ["1", "2", "3", "Error"],
                "correct_index": 2,
            },
            {
                "question_text": "What is printed by this code?",
                "language": "python",
                "analysis_type": "output",
                "code_snippet": "data = {'a': 3, 'b': 5}\nprint(data['b'])",
                "answers": ["a", "3", "5", "Error"],
                "correct_index": 2,
            },
        ],
        "drag_drop": [
            {
                "question_text": "Arrange the steps for queue processing.",
                "blocks": [
                    "Add items to the back of the queue",
                    "Take the front item for processing",
                    "Process the front item",
                    "Repeat until the queue is empty",
                ],
            }
        ],
    },
    "networking": {
        "mcq": [
            {
                "question_text": "What is the main purpose of DNS?",
                "options": [
                    "To encrypt files",
                    "To translate domain names into IP addresses",
                    "To sort webpages",
                    "To store passwords",
                ],
                "correct_index": 1,
            },
            {
                "question_text": "Which protocol is commonly used to load webpages?",
                "options": ["FTP", "HTTP", "SMTP", "DNS"],
                "correct_index": 1,
            },
            {
                "question_text": "What does LAN stand for?",
                "options": [
                    "Large Access Network",
                    "Local Area Network",
                    "Linked Array Node",
                    "Long Area Network",
                ],
                "correct_index": 1,
            },
            {
                "question_text": "Why is packet switching useful?",
                "options": [
                    "It allows data to travel in small manageable chunks",
                    "It removes the need for routers",
                    "It keeps all data on one server only",
                    "It guarantees zero delay",
                ],
                "correct_index": 0,
            },
        ],
        "poll": [
            {
                "question_text": "Which networking topic feels hardest?",
                "options": ["DNS", "Protocols", "IP addresses", "Packet switching"],
            }
        ],
        "type_answer": [
            {
                "question_text": "What protocol is commonly used to transfer webpages?",
                "correct_answers": ["http", "HTTP"],
            }
        ],
        "code": [
            {
                "question_text": "A student types a website name into a browser. What happens first?",
                "language": "python",
                "analysis_type": "output",
                "code_snippet": "# Conceptual networking question",
                "answers": [
                    "The browser asks DNS for the IP address",
                    "The page is printed",
                    "The router formats the hard drive",
                    "The server shuts down",
                ],
                "correct_index": 0,
            }
        ],
        "drag_drop": [
            {
                "question_text": "Arrange the simplified steps of loading a webpage.",
                "blocks": [
                    "Enter the website address in the browser",
                    "Use DNS to find the IP address",
                    "Send a request to the web server",
                    "Receive and display the webpage",
                ],
            }
        ],
    },
    "tracing_debugging": {
        "mcq": [
            {
                "question_text": "What kind of error is caused by a missing colon in Python?",
                "options": ["Syntax error", "Logic error", "Runtime error", "Network error"],
                "correct_index": 0,
            },
            {
                "question_text": "Which of these is most likely a logic error?",
                "options": [
                    "Using = instead of == in a condition",
                    "Missing a closing bracket",
                    "Misspelling print as prnit",
                    "Forgetting a colon after if",
                ],
                "correct_index": 0,
            },
            {
                "question_text": "What is the output of [1, 2, 3][1]?",
                "options": ["1", "2", "3", "Error"],
                "correct_index": 1,
            },
            {
                "question_text": "Why is tracing code useful?",
                "options": [
                    "It helps follow how values change step by step",
                    "It compiles code faster",
                    "It replaces testing",
                    "It removes the need for logic",
                ],
                "correct_index": 0,
            },
        ],
        "poll": [
            {
                "question_text": "Which debugging issue frustrates you most?",
                "options": ["Syntax errors", "Logic errors", "Runtime errors", "Tracing loops"],
            }
        ],
        "type_answer": [
            {
                "question_text": "What type of error occurs when code runs but gives the wrong answer?",
                "correct_answers": ["logic error", "logical error"],
            }
        ],
        "code": [
            {
                "question_text": "What is printed by this code?",
                "language": "python",
                "analysis_type": "output",
                "code_snippet": "total = 0\nfor n in [2, 4, 6]:\n    total += n\nprint(total)",
                "answers": ["6", "10", "12", "14"],
                "correct_index": 2,
            },
            {
                "question_text": "Why will this code fail?",
                "language": "python",
                "analysis_type": "output",
                "code_snippet": "def add(a, b)\n    return a + b",
                "answers": [
                    "Missing colon after function header",
                    "Wrong indentation on return only",
                    "a and b must be strings",
                    "Functions cannot return values",
                ],
                "correct_index": 0,
            },
        ],
        "drag_drop": [
            {
                "question_text": "Arrange the debugging process in a sensible order.",
                "blocks": [
                    "Read the error message or observe the wrong output",
                    "Trace the code and inspect variable values",
                    "Identify the faulty line or logic",
                    "Fix the issue and test again",
                ],
            }
        ],
    },
}


PASSWORD = "Password123"


class Command(BaseCommand):
    help = "Seed the database with realistic users, quizzes, questions, attempts, games, and leaderboard data"

    @transaction.atomic
    def handle(self, *args, **kwargs):
        self.fake = Faker()
        self.tag_model = self.get_model("Tag")
        self.quiz_attempt_model = self.get_model("QuizAttempt")
        self.code_question_model = self.get_model("CodeAnalysisQuestion")
        self.drag_drop_model = self.get_model("CodeDragDropQuestion")
        self.pin_counter = 410000

        self.stdout.write("Clearing previous seeded data...")
        self.clear_seed_data()

        self.stdout.write("Creating tags...")
        tags = self.create_tags()

        self.stdout.write("Creating teachers and students...")
        teachers = self.create_teachers(20)
        students = self.create_students(200)

        self.stdout.write("Creating friendships...")
        self.create_friendships(students, teachers)

        self.stdout.write("Creating quizzes and question banks...")
        quizzes = self.create_quizzes(teachers, tags)

        self.stdout.write("Creating finished games and leaderboard data...")
        self.create_games_and_participants(quizzes, teachers, students)

        self.stdout.write("Creating non-live and live attempts...")
        self.create_attempts(quizzes, students)

        self.stdout.write(self.style.SUCCESS("Seed complete."))
        self.stdout.write(self.style.SUCCESS(f"Teachers created: {len(teachers)}"))
        self.stdout.write(self.style.SUCCESS(f"Students created: {len(students)}"))
        self.stdout.write(self.style.SUCCESS(f"Quizzes created: {len(quizzes)}"))

    def get_model(self, model_name):
        try:
            return apps.get_model("polling", model_name)
        except LookupError:
            return None

    def model_field_names(self, model):
        return {field.name for field in model._meta.get_fields()}

    def create_model_instance(self, model, **kwargs):
        valid_fields = self.model_field_names(model)
        filtered_kwargs = {k: v for k, v in kwargs.items() if k in valid_fields}
        return model.objects.create(**filtered_kwargs)

    def clear_seed_data(self):
        usernames = [f"seed_teacher_{i}" for i in range(1, 13)]
        usernames += [f"seed_student_{i}" for i in range(1, 121)]
        usernames += ["seed_demo_student"]

        seeded_users = User.objects.filter(username__in=usernames)

        FriendRequest.objects.filter(sender__in=seeded_users).delete()
        FriendRequest.objects.filter(recipient__in=seeded_users).delete()

        if self.quiz_attempt_model:
            self.quiz_attempt_model.objects.filter(user__in=seeded_users).delete()

        Participant.objects.filter(user__in=seeded_users).delete()
        Game.objects.filter(host__in=seeded_users).delete()
        Quiz.objects.filter(creator__in=seeded_users).delete()

        seeded_users.delete()

        if self.tag_model:
            self.tag_model.objects.filter(name__in=TAG_NAMES).delete()

    def create_tags(self):
        if not self.tag_model:
            return {}

        tags = {}
        for name in TAG_NAMES:
            tags[name] = self.tag_model.objects.create(name=name)
        return tags

    def create_teachers(self, count):
        teacher_names = [
            "Mr Ahmed", "Ms Khan", "Mrs Patel", "Mr Lewis", "Ms Carter",
            "Mrs Ali", "Mr Shah", "Ms Williams", "Mr Taylor", "Mrs Brown",
            "Ms Evans", "Mr Morgan", "Dr Singh", "Ms Green", "Mr Hughes",
            "Mrs Cooper", "Mr Hall", "Ms Bell", "Dr Foster", "Mrs Reed",
        ]

        teachers = []
        for i in range(1, count + 1):
            display_name = teacher_names[i - 1] if i - 1 < len(teacher_names) else f"Teacher {i}"
            user = User.objects.create_user(
                username=f"seed_teacher_{i}",
                email=f"seed_teacher_{i}@example.com",
                password=PASSWORD,
                role=User.Role.TEACHER,
                display_name=display_name,
            )
            teachers.append(user)
        return teachers


    def create_students(self, count):
        students = []

        demo_student = User.objects.create_user(
            username="seed_demo_student",
            email="seed_demo_student@example.com",
            password=PASSWORD,
            role=User.Role.STUDENT,
            display_name="Demo Student",
        )
        students.append(demo_student)

        first_names = [
            "Adam", "Aisha", "Bilal", "Chloe", "Daniel", "Ethan", "Fatima", "Grace",
            "Hana", "Isaac", "Jamal", "Leah", "Mariam", "Noah", "Omar", "Priya",
            "Rayan", "Sana", "Tariq", "Yasmin", "Zara", "Liam", "Mia", "Ibrahim",
            "Amira", "Joshua", "Emily", "Sophie", "Yusuf", "Nadia",
        ]

        for i in range(1, count + 1):
            display_name = f"{choice(first_names)} {i}"
            user = User.objects.create_user(
                username=f"seed_student_{i}",
                email=f"seed_student_{i}@example.com",
                password=PASSWORD,
                role=User.Role.STUDENT,
                display_name=display_name,
            )
            students.append(user)

        return students


    def create_friendships(self, students, teachers):
        demo_student = students[0]

        accepted_friends = sample(students[1:90], 20)
        pending_friends = sample(students[90:150], 12)
        teacher_friends = sample(teachers, 6)

        for friend in accepted_friends:
            FriendRequest.objects.create(
                sender=demo_student,
                recipient=friend,
                status=FriendRequest.Status.ACCEPTED,
            )

        for friend in pending_friends:
            FriendRequest.objects.create(
                sender=demo_student,
                recipient=friend,
                status=FriendRequest.Status.PENDING,
            )

        for teacher in teacher_friends:
            FriendRequest.objects.create(
                sender=teacher,
                recipient=demo_student,
                status=FriendRequest.Status.ACCEPTED,
            )

        # broader friendship network among students
        friendship_pairs = []
        student_pool = students[1:180]

        for _ in range(80):
            sender, recipient = sample(student_pool, 2)
            friendship_pairs.append((sender, recipient, FriendRequest.Status.ACCEPTED))

        for _ in range(30):
            sender, recipient = sample(student_pool, 2)
            friendship_pairs.append((sender, recipient, FriendRequest.Status.PENDING))

        for sender, recipient, status in friendship_pairs:
            if sender.id == recipient.id:
                continue
            FriendRequest.objects.get_or_create(
                sender=sender,
                recipient=recipient,
                defaults={"status": status},
            )


    def create_quizzes(self, teachers, tags):
        quizzes = []
        quiz_templates = QUIZ_BLUEPRINTS * 9
        shuffle(quiz_templates)
        quiz_templates = quiz_templates[:72]

        for index, blueprint in enumerate(quiz_templates):
            creator = choice(teachers)

            quiz = self.create_model_instance(
                Quiz,
                title=choice([
                    blueprint["title"],
                    f"{blueprint['title']} - Set A",
                    f"{blueprint['title']} - Set B",
                    f"{blueprint['title']} - Revision Quiz",
                    f"{blueprint['title']} - Practice Paper",
                    f"{blueprint['title']} - Challenge Set",
                ]),
                creator=creator,
                description=blueprint["description"],
                is_public=True,
                rating=randint(8, 95),
                total_plays=randint(40, 700),
                time_limit_per_question=choice([20, 25, 30, 35, 40]),
            )

            if self.tag_model and hasattr(quiz, "tags"):
                selected_tags = [tags[name] for name in blueprint["tags"] if name in tags]
                quiz.tags.set(selected_tags)

            bank = CS_QUESTION_BANK[blueprint["bank_key"]]

            self.create_mcq_questions(quiz, bank["mcq"])
            self.create_poll_questions(quiz, bank["poll"])
            self.create_type_answer_questions(quiz, bank["type_answer"])
            self.create_code_questions(quiz, bank["code"])
            self.create_drag_drop_questions(quiz, bank["drag_drop"])

            quizzes.append(quiz)

        return quizzes


    def create_mcq_questions(self, quiz, questions):
        for item in questions:
            question = self.create_model_instance(
                MultipleChoiceQuestion,
                quiz=quiz,
                question_text=item["question_text"],
                points=100,
                difficulty=choice(["easy", "medium", "hard"]),
                min_answers=2,
                max_answers=4,
                allow_multiple_correct=False,
            )

            for idx, option in enumerate(item["options"]):
                Answer.objects.create(
                    question=question,
                    answer_text=option,
                    is_correct=(idx == item["correct_index"]),
                    order=idx + 1,
                )


    def create_poll_questions(self, quiz, questions):
        for item in questions:
            question = self.create_model_instance(
                PollQuestion,
                quiz=quiz,
                question_text=item["question_text"],
                points=0,
                show_results_after=True,
                allow_anonymous=True,
            )

            for idx, option in enumerate(item["options"]):
                PollAnswer.objects.create(
                    question=question,
                    answer_text=option,
                    response_count=randint(0, 25),
                    order=idx + 1,
                )


    def create_type_answer_questions(self, quiz, questions):
        for item in questions:
            self.create_model_instance(
                TypeAnswerQuestion,
                quiz=quiz,
                question_text=item["question_text"],
                correct_answers=item["correct_answers"],
                case_sensitive=False,
                allow_partial_match=False,
                max_length=200,
                points=100,
                difficulty=choice(["easy", "medium"]),
            )


    def create_code_questions(self, quiz, questions):
        if not self.code_question_model:
            return

        for item in questions:
            question = self.create_model_instance(
                self.code_question_model,
                quiz=quiz,
                question_text=item["question_text"],
                points=150,
                difficulty="medium",
                language=item["language"],
                analysis_type=item["analysis_type"],
                code_snippet=item["code_snippet"],
            )

            for idx, option in enumerate(item["answers"]):
                Answer.objects.create(
                    question=question,
                    answer_text=option,
                    is_correct=(idx == item["correct_index"]),
                    order=idx + 1,
                )


    def create_drag_drop_questions(self, quiz, questions):
        if not self.drag_drop_model:
            return

        for item in questions:
            correct_order = item["blocks"][:]
            shuffled_blocks = item["blocks"][:]
            shuffle(shuffled_blocks)

            self.create_model_instance(
                self.drag_drop_model,
                quiz=quiz,
                question_text=item["question_text"],
                points=120,
                difficulty="medium",
                code_blocks=shuffled_blocks,
                correct_order=correct_order,
            )


    def create_games_and_participants(self, quizzes, teachers, students):
        demo_student = students[0]
        finished_quizzes = sample(quizzes, 36)

        strong_students = students[1:31]
        average_students = students[31:141]
        weaker_students = students[141:]

        for index, quiz in enumerate(finished_quizzes):
            game = self.create_model_instance(
                Game,
                quiz=quiz,
                host=teachers[index % len(teachers)],
                pin=str(self.pin_counter + index),
                status="finished",
                score=randint(60, 100),
            )

            player_count = randint(14, 26)

            selected_strong = sample(strong_students, min(4, len(strong_students)))
            selected_average = sample(average_students, min(12, len(average_students)))
            selected_weaker = sample(weaker_students, min(max(player_count - 1 - len(selected_strong) - len(selected_average), 2), len(weaker_students)))

            game_players = [demo_student] + selected_strong + selected_average + selected_weaker
            shuffle(game_players)
            game_players = game_players[:player_count]

            participant_rows = []

            for player in game_players:
                if player in strong_students:
                    score = randint(750, 1200)
                elif player in average_students or player == demo_student:
                    score = randint(350, 850)
                else:
                    score = randint(80, 500)

                participant_rows.append((player, score))

            participant_rows.sort(key=lambda row: row[1], reverse=True)

            for player, score in participant_rows:
                self.create_model_instance(
                    Participant,
                    game=game,
                    user=player,
                    display_name=player.display_name or player.username,
                    score=score,
                    is_active=False,
                    joined_at=timezone.now() - timedelta(days=randint(0, 35)),
                )


    def create_attempts(self, quizzes, students):
        if not self.quiz_attempt_model:
            return

        now = timezone.now()
        recent_quizzes = quizzes[:18]
        mid_quizzes = quizzes[18:45]
        older_quizzes = quizzes[45:]

        strong_students = students[1:31]
        average_students = students[31:141]
        weaker_students = students[141:]

        for student in students:
            attempt_total = randint(8, 12)

            chosen_recent = sample(recent_quizzes, min(4, len(recent_quizzes)))
            chosen_mid = sample(mid_quizzes, min(4, len(mid_quizzes)))
            remaining_needed = max(attempt_total - len(chosen_recent) - len(chosen_mid), 0)
            chosen_old = sample(older_quizzes, min(remaining_needed, len(older_quizzes)))

            attempted_quizzes = chosen_recent + chosen_mid + chosen_old
            shuffle(attempted_quizzes)

            for attempt_index, quiz in enumerate(attempted_quizzes):
                attempted_at = now - timedelta(
                    days=randint(0, 40),
                    hours=randint(0, 23),
                    minutes=randint(0, 59),
                )

                if attempt_index < 5:
                    attempt_type = "non_live"
                else:
                    attempt_type = choice(["non_live", "live"])

                if student in strong_students:
                    score = randint(72, 98)
                elif student in average_students or student == students[0]:
                    score = randint(55, 88)
                else:
                    score = randint(35, 75)

                self.create_quiz_attempt(
                    user=student,
                    quiz=quiz,
                    score=score,
                    completed=True,
                    attempt_type=attempt_type,
                    attempted_at=attempted_at,
                )

        demo_student = students[0]
        for offset, quiz in enumerate(sample(recent_quizzes, 6)):
            self.create_quiz_attempt(
                user=demo_student,
                quiz=quiz,
                score=randint(78, 96),
                completed=True,
                attempt_type="non_live",
                attempted_at=now - timedelta(hours=offset + 1),
            )


        demo_student = students[0]
        for offset, quiz in enumerate(recent_quizzes[:5]):
            self.create_quiz_attempt(
                user=demo_student,
                quiz=quiz,
                score=randint(70, 96),
                completed=True,
                attempt_type="non_live",
                attempted_at=now - timedelta(hours=offset + 1),
            )

    def create_quiz_attempt(self, **kwargs):
        if not self.quiz_attempt_model:
            return

        valid_fields = self.model_field_names(self.quiz_attempt_model)
        payload = {k: v for k, v in kwargs.items() if k in valid_fields}

        if "attempt_type" not in valid_fields:
            payload.pop("attempt_type", None)
        if "completed" not in valid_fields:
            payload.pop("completed", None)
        if "attempted_at" not in valid_fields:
            payload.pop("attempted_at", None)

        self.quiz_attempt_model.objects.create(**payload)
