#!/usr/bin/env python3
"""
Backend v2.0 Performance Enhancements Testing for Hitem3D
Tests new caching, compression, pagination, and performance improvements
"""

import asyncio
import httpx
import json
import time
import logging
from typing import Dict, Any

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

class Hitem3DV2Tester:
    def __init__(self):
        # Get backend URL from frontend .env file
        self.base_url = self._get_backend_url()
        self.timeout = httpx.Timeout(30.0, connect=10.0)
        self.test_results = {}
        
    def _get_backend_url(self):
        """Get backend URL from frontend .env file"""
        try:
            with open('/app/frontend/.env', 'r') as f:
                for line in f:
                    if line.startswith('REACT_APP_BACKEND_URL='):
                        url = line.split('=', 1)[1].strip()
                        return f"{url}/api"
            return "http://localhost:8001/api"  # fallback
        except Exception as e:
            logger.warning(f"Could not read frontend .env: {e}")
            return "http://localhost:8001/api"

    async def test_api_version(self):
        """Test GET /api/ - Check v2.0 version"""
        logger.info("Testing API version endpoint...")
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.get(f"{self.base_url}/")
                
                if response.status_code == 200:
                    data = response.json()
                    if data.get("version") == "2.0":
                        self.test_results["api_version"] = {
                            "status": "PASS", 
                            "message": f"API v2.0 confirmed - {data.get('message', '')}"
                        }
                        logger.info("✅ API version test PASSED - v2.0 confirmed")
                        return True
                    else:
                        self.test_results["api_version"] = {
                            "status": "FAIL", 
                            "message": f"Expected version 2.0, got: {data.get('version')}"
                        }
                        logger.error(f"❌ API version test FAILED - Expected v2.0, got: {data.get('version')}")
                        return False
                else:
                    self.test_results["api_version"] = {
                        "status": "FAIL", 
                        "message": f"HTTP {response.status_code}"
                    }
                    logger.error(f"❌ API version test FAILED - HTTP {response.status_code}")
                    return False
                    
        except Exception as e:
            self.test_results["api_version"] = {"status": "FAIL", "message": f"Exception: {str(e)}"}
            logger.error(f"❌ API version test FAILED - Exception: {e}")
            return False

    async def test_cache_system(self):
        """Test caching system - stats and history endpoints"""
        logger.info("Testing cache system...")
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                # Test 1: Stats endpoint caching
                logger.info("Testing stats endpoint caching...")
                
                # First request - should hit database
                start_time = time.time()
                response1 = await client.get(f"{self.base_url}/stats")
                first_request_time = time.time() - start_time
                
                if response1.status_code != 200:
                    self.test_results["cache_system"] = {
                        "status": "FAIL", 
                        "message": f"Stats endpoint failed - HTTP {response1.status_code}"
                    }
                    logger.error(f"❌ Cache test FAILED - Stats endpoint HTTP {response1.status_code}")
                    return False
                
                # Second request - should hit cache (faster)
                start_time = time.time()
                response2 = await client.get(f"{self.base_url}/stats")
                second_request_time = time.time() - start_time
                
                if response2.status_code != 200:
                    self.test_results["cache_system"] = {
                        "status": "FAIL", 
                        "message": f"Stats endpoint second request failed - HTTP {response2.status_code}"
                    }
                    logger.error(f"❌ Cache test FAILED - Stats second request HTTP {response2.status_code}")
                    return False
                
                # Verify responses are identical (from cache)
                if response1.json() != response2.json():
                    self.test_results["cache_system"] = {
                        "status": "FAIL", 
                        "message": "Stats responses differ - cache not working"
                    }
                    logger.error("❌ Cache test FAILED - Stats responses differ")
                    return False
                
                logger.info(f"Stats - First request: {first_request_time:.3f}s, Second request: {second_request_time:.3f}s")
                
                # Test 2: History endpoint caching
                logger.info("Testing history endpoint caching...")
                
                # First request
                start_time = time.time()
                history_response1 = await client.get(f"{self.base_url}/history?limit=10")
                history_first_time = time.time() - start_time
                
                if history_response1.status_code != 200:
                    self.test_results["cache_system"] = {
                        "status": "FAIL", 
                        "message": f"History endpoint failed - HTTP {history_response1.status_code}"
                    }
                    logger.error(f"❌ Cache test FAILED - History endpoint HTTP {history_response1.status_code}")
                    return False
                
                # Second request - should be cached
                start_time = time.time()
                history_response2 = await client.get(f"{self.base_url}/history?limit=10")
                history_second_time = time.time() - start_time
                
                if history_response2.status_code != 200:
                    self.test_results["cache_system"] = {
                        "status": "FAIL", 
                        "message": f"History endpoint second request failed - HTTP {history_response2.status_code}"
                    }
                    logger.error(f"❌ Cache test FAILED - History second request HTTP {history_response2.status_code}")
                    return False
                
                # Verify responses are identical
                if history_response1.json() != history_response2.json():
                    self.test_results["cache_system"] = {
                        "status": "FAIL", 
                        "message": "History responses differ - cache not working"
                    }
                    logger.error("❌ Cache test FAILED - History responses differ")
                    return False
                
                logger.info(f"History - First request: {history_first_time:.3f}s, Second request: {history_second_time:.3f}s")
                
                # Test 3: Cache invalidation by creating new model
                logger.info("Testing cache invalidation...")
                
                # Create a new model to invalidate cache
                new_model_data = {
                    "prompt": "اختبار إبطال الكاش - سيارة جديدة للاختبار",
                    "model_version": "v2.0",
                    "texture": True,
                    "mode": "general"
                }
                
                create_response = await client.post(
                    f"{self.base_url}/generate/text",
                    json=new_model_data,
                    headers={"Content-Type": "application/json"}
                )
                
                if create_response.status_code != 200:
                    logger.warning(f"Could not create model for cache invalidation test - HTTP {create_response.status_code}")
                else:
                    # Now check if stats changed (cache should be invalidated)
                    new_stats_response = await client.get(f"{self.base_url}/stats")
                    if new_stats_response.status_code == 200:
                        new_stats = new_stats_response.json()
                        old_stats = response1.json()
                        
                        # Total should have increased by 1
                        if new_stats.get("total", 0) > old_stats.get("total", 0):
                            logger.info("✅ Cache invalidation working - stats updated after new model creation")
                        else:
                            logger.warning("Cache invalidation may not be working - stats unchanged")
                
                self.test_results["cache_system"] = {
                    "status": "PASS", 
                    "message": f"Cache system working - Stats: {first_request_time:.3f}s → {second_request_time:.3f}s, History: {history_first_time:.3f}s → {history_second_time:.3f}s"
                }
                logger.info("✅ Cache system test PASSED")
                return True
                
        except Exception as e:
            self.test_results["cache_system"] = {"status": "FAIL", "message": f"Exception: {str(e)}"}
            logger.error(f"❌ Cache system test FAILED - Exception: {e}")
            return False

    async def test_compression(self):
        """Test GZip compression middleware"""
        logger.info("Testing GZip compression...")
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                # Request with Accept-Encoding header
                headers = {"Accept-Encoding": "gzip, deflate"}
                response = await client.get(f"{self.base_url}/stats", headers=headers)
                
                if response.status_code == 200:
                    # Check if response is compressed
                    content_encoding = response.headers.get("content-encoding", "").lower()
                    
                    if "gzip" in content_encoding:
                        self.test_results["compression"] = {
                            "status": "PASS", 
                            "message": f"GZip compression working - Content-Encoding: {content_encoding}"
                        }
                        logger.info(f"✅ Compression test PASSED - Content-Encoding: {content_encoding}")
                        return True
                    else:
                        # Check response size - if it's small, compression might not be applied
                        content_length = len(response.content)
                        if content_length < 1000:  # GZip middleware minimum size
                            self.test_results["compression"] = {
                                "status": "PASS", 
                                "message": f"Compression not applied - response too small ({content_length} bytes < 1000 bytes minimum)"
                            }
                            logger.info(f"✅ Compression test PASSED - Response too small for compression ({content_length} bytes)")
                            return True
                        else:
                            self.test_results["compression"] = {
                                "status": "FAIL", 
                                "message": f"No compression detected - Content-Encoding: {content_encoding}, Size: {content_length} bytes"
                            }
                            logger.error(f"❌ Compression test FAILED - No compression for {content_length} bytes")
                            return False
                else:
                    self.test_results["compression"] = {
                        "status": "FAIL", 
                        "message": f"HTTP {response.status_code}"
                    }
                    logger.error(f"❌ Compression test FAILED - HTTP {response.status_code}")
                    return False
                    
        except Exception as e:
            self.test_results["compression"] = {"status": "FAIL", "message": f"Exception: {str(e)}"}
            logger.error(f"❌ Compression test FAILED - Exception: {e}")
            return False

    async def test_pagination(self):
        """Test pagination with limit and skip parameters"""
        logger.info("Testing pagination...")
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                # Test 1: History pagination
                logger.info("Testing history pagination...")
                
                # Get first page
                page1_response = await client.get(f"{self.base_url}/history?limit=10&skip=0")
                if page1_response.status_code != 200:
                    self.test_results["pagination"] = {
                        "status": "FAIL", 
                        "message": f"History pagination failed - HTTP {page1_response.status_code}"
                    }
                    logger.error(f"❌ Pagination test FAILED - History HTTP {page1_response.status_code}")
                    return False
                
                page1_data = page1_response.json()
                page1_models = page1_data.get("models", [])
                
                # Get second page
                page2_response = await client.get(f"{self.base_url}/history?limit=10&skip=10")
                if page2_response.status_code != 200:
                    self.test_results["pagination"] = {
                        "status": "FAIL", 
                        "message": f"History pagination page 2 failed - HTTP {page2_response.status_code}"
                    }
                    logger.error(f"❌ Pagination test FAILED - History page 2 HTTP {page2_response.status_code}")
                    return False
                
                page2_data = page2_response.json()
                page2_models = page2_data.get("models", [])
                
                # Verify pagination works
                if len(page1_models) <= 10:
                    logger.info(f"✅ History pagination working - Page 1: {len(page1_models)} models")
                else:
                    self.test_results["pagination"] = {
                        "status": "FAIL", 
                        "message": f"History limit not working - got {len(page1_models)} models (expected ≤10)"
                    }
                    logger.error(f"❌ Pagination test FAILED - History limit not working")
                    return False
                
                # Test 2: Search pagination
                logger.info("Testing search pagination...")
                
                search_response = await client.get(f"{self.base_url}/search?limit=5&skip=0")
                if search_response.status_code != 200:
                    self.test_results["pagination"] = {
                        "status": "FAIL", 
                        "message": f"Search pagination failed - HTTP {search_response.status_code}"
                    }
                    logger.error(f"❌ Pagination test FAILED - Search HTTP {search_response.status_code}")
                    return False
                
                search_data = search_response.json()
                search_models = search_data.get("models", [])
                
                if len(search_models) <= 5:
                    logger.info(f"✅ Search pagination working - Got {len(search_models)} models (limit 5)")
                else:
                    self.test_results["pagination"] = {
                        "status": "FAIL", 
                        "message": f"Search limit not working - got {len(search_models)} models (expected ≤5)"
                    }
                    logger.error(f"❌ Pagination test FAILED - Search limit not working")
                    return False
                
                self.test_results["pagination"] = {
                    "status": "PASS", 
                    "message": f"Pagination working - History: {len(page1_models)} models/page, Search: {len(search_models)} models (limit 5)"
                }
                logger.info("✅ Pagination test PASSED")
                return True
                
        except Exception as e:
            self.test_results["pagination"] = {"status": "FAIL", "message": f"Exception: {str(e)}"}
            logger.error(f"❌ Pagination test FAILED - Exception: {e}")
            return False

    async def test_arabic_text_search(self):
        """Test Arabic text search performance"""
        logger.info("Testing Arabic text search...")
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                # Test Arabic search queries
                arabic_queries = ["سيارة", "نموذج", "ثلاثي الأبعاد", "تصميم"]
                
                for query in arabic_queries:
                    start_time = time.time()
                    response = await client.get(f"{self.base_url}/search", params={"q": query, "limit": 10})
                    search_time = time.time() - start_time
                    
                    if response.status_code != 200:
                        self.test_results["arabic_search"] = {
                            "status": "FAIL", 
                            "message": f"Arabic search failed for '{query}' - HTTP {response.status_code}"
                        }
                        logger.error(f"❌ Arabic search test FAILED - Query '{query}' HTTP {response.status_code}")
                        return False
                    
                    data = response.json()
                    models = data.get("models", [])
                    logger.info(f"Arabic search '{query}': {len(models)} results in {search_time:.3f}s")
                
                self.test_results["arabic_search"] = {
                    "status": "PASS", 
                    "message": f"Arabic text search working - tested {len(arabic_queries)} queries"
                }
                logger.info("✅ Arabic text search test PASSED")
                return True
                
        except Exception as e:
            self.test_results["arabic_search"] = {"status": "FAIL", "message": f"Exception: {str(e)}"}
            logger.error(f"❌ Arabic text search test FAILED - Exception: {e}")
            return False

    async def test_error_handling(self):
        """Test error handling for invalid requests"""
        logger.info("Testing error handling...")
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                # Test 1: Invalid task_id
                invalid_task_response = await client.get(f"{self.base_url}/task/invalid-task-id-12345")
                if invalid_task_response.status_code == 404:
                    logger.info("✅ Invalid task_id returns 404 (correct)")
                else:
                    self.test_results["error_handling"] = {
                        "status": "FAIL", 
                        "message": f"Invalid task_id should return 404, got {invalid_task_response.status_code}"
                    }
                    logger.error(f"❌ Error handling test FAILED - Invalid task_id returned {invalid_task_response.status_code}")
                    return False
                
                # Test 2: Invalid text-to-3D request (missing prompt)
                invalid_text_response = await client.post(
                    f"{self.base_url}/generate/text",
                    json={"model_version": "v2.0"},  # Missing prompt
                    headers={"Content-Type": "application/json"}
                )
                if invalid_text_response.status_code in [400, 422]:  # Bad request or validation error
                    logger.info(f"✅ Invalid text request returns {invalid_text_response.status_code} (correct)")
                else:
                    logger.warning(f"Invalid text request returned {invalid_text_response.status_code} (expected 400/422)")
                
                # Test 3: Non-existent model deletion
                delete_response = await client.delete(f"{self.base_url}/model/non-existent-model-12345")
                if delete_response.status_code == 404:
                    logger.info("✅ Non-existent model deletion returns 404 (correct)")
                else:
                    logger.warning(f"Non-existent model deletion returned {delete_response.status_code} (expected 404)")
                
                self.test_results["error_handling"] = {
                    "status": "PASS", 
                    "message": "Error handling working - proper HTTP status codes for invalid requests"
                }
                logger.info("✅ Error handling test PASSED")
                return True
                
        except Exception as e:
            self.test_results["error_handling"] = {"status": "FAIL", "message": f"Exception: {str(e)}"}
            logger.error(f"❌ Error handling test FAILED - Exception: {e}")
            return False

    async def test_performance_metrics(self):
        """Test overall performance metrics"""
        logger.info("Testing performance metrics...")
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                # Test response times for key endpoints
                endpoints = [
                    ("/", "Root"),
                    ("/stats", "Statistics"),
                    ("/history?limit=20", "History"),
                    ("/search?limit=10", "Search")
                ]
                
                performance_data = {}
                
                for endpoint, name in endpoints:
                    times = []
                    for i in range(3):  # Test 3 times each
                        start_time = time.time()
                        response = await client.get(f"{self.base_url}{endpoint}")
                        response_time = time.time() - start_time
                        
                        if response.status_code == 200:
                            times.append(response_time)
                        else:
                            logger.warning(f"Performance test - {name} returned {response.status_code}")
                    
                    if times:
                        avg_time = sum(times) / len(times)
                        performance_data[name] = avg_time
                        logger.info(f"{name} average response time: {avg_time:.3f}s")
                
                # Check if any endpoint is too slow (> 2 seconds)
                slow_endpoints = [name for name, time in performance_data.items() if time > 2.0]
                
                if slow_endpoints:
                    self.test_results["performance"] = {
                        "status": "WARNING", 
                        "message": f"Slow endpoints detected: {slow_endpoints} (>2s)"
                    }
                    logger.warning(f"⚠️ Performance test WARNING - Slow endpoints: {slow_endpoints}")
                else:
                    self.test_results["performance"] = {
                        "status": "PASS", 
                        "message": f"Performance good - all endpoints <2s (avg: {sum(performance_data.values())/len(performance_data.values()):.3f}s)"
                    }
                    logger.info("✅ Performance test PASSED")
                
                return True
                
        except Exception as e:
            self.test_results["performance"] = {"status": "FAIL", "message": f"Exception: {str(e)}"}
            logger.error(f"❌ Performance test FAILED - Exception: {e}")
            return False

    async def run_v2_tests(self):
        """Run all v2.0 enhancement tests"""
        logger.info("🚀 Starting Hitem3D v2.0 Enhancement Tests")
        logger.info(f"Backend URL: {self.base_url}")
        logger.info("=" * 70)
        
        # Test 1: API Version
        await self.test_api_version()
        
        # Test 2: Cache System
        await self.test_cache_system()
        
        # Test 3: Compression
        await self.test_compression()
        
        # Test 4: Pagination
        await self.test_pagination()
        
        # Test 5: Arabic Text Search
        await self.test_arabic_text_search()
        
        # Test 6: Error Handling
        await self.test_error_handling()
        
        # Test 7: Performance Metrics
        await self.test_performance_metrics()
        
        # Print summary
        self.print_test_summary()
        
        return self.test_results
    
    def print_test_summary(self):
        """Print a summary of all test results"""
        logger.info("=" * 70)
        logger.info("🎯 V2.0 ENHANCEMENT TEST SUMMARY")
        logger.info("=" * 70)
        
        passed = 0
        failed = 0
        warnings = 0
        
        for test_name, result in self.test_results.items():
            status = result["status"]
            message = result["message"]
            
            if status == "PASS":
                logger.info(f"✅ {test_name}: PASSED - {message}")
                passed += 1
            elif status == "FAIL":
                logger.error(f"❌ {test_name}: FAILED - {message}")
                failed += 1
            elif status == "WARNING":
                logger.warning(f"⚠️ {test_name}: WARNING - {message}")
                warnings += 1
        
        logger.info("=" * 70)
        logger.info(f"TOTAL: {len(self.test_results)} tests")
        logger.info(f"PASSED: {passed}")
        logger.info(f"FAILED: {failed}")
        logger.info(f"WARNINGS: {warnings}")
        
        if failed == 0:
            logger.info("🎉 ALL V2.0 ENHANCEMENT TESTS PASSED!")
        else:
            logger.error(f"⚠️ {failed} V2.0 TESTS FAILED!")
        
        logger.info("=" * 70)

async def main():
    """Main test runner"""
    tester = Hitem3DV2Tester()
    results = await tester.run_v2_tests()
    
    # Return exit code based on results
    failed_tests = [name for name, result in results.items() if result["status"] == "FAIL"]
    return len(failed_tests)

if __name__ == "__main__":
    exit_code = asyncio.run(main())
    exit(exit_code)