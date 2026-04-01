from django.test import TestCase
from polling.models import Tag

class TagModelTest(TestCase):
    def test_tag_str(self):
        tag = Tag.objects.create(name="python")
        self.assertEqual(str(tag), "python")