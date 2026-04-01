from django.test import TestCase
from rest_framework.test import APIRequestFactory
from polling.views.health_views import HealthCheckView

class HealthCheckTest(TestCase):
    def test_health_check(self):
        factory = APIRequestFactory()
        request = factory.get('/health/')
        view = HealthCheckView.as_view()
        
        response = view(request)
        
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['status'], 'ok')
        self.assertEqual(response.data['service'], 'polling-api')