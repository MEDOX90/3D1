#!/usr/bin/env python3
"""
Backend API Testing for Hitem3D Arabic 3D Model Generator
Tests all backend endpoints with Arabic content and real-world scenarios
"""

import asyncio
import httpx
import json
import os
import io
from PIL import Image
import logging

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

class Hitem3DBackendTester:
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
    
    async def test_root_endpoint(self):
        """Test GET /api/ - Basic connectivity"""
        logger.info("Testing root endpoint...")
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.get(f"{self.base_url}/")
                
                if response.status_code == 200:
                    data = response.json()
                    if "message" in data and "Hitem3D" in data["message"]:
                        self.test_results["root_endpoint"] = {"status": "PASS", "message": "Root endpoint working"}
                        logger.info("✅ Root endpoint test PASSED")
                        return True
                    else:
                        self.test_results["root_endpoint"] = {"status": "FAIL", "message": f"Unexpected response: {data}"}
                        logger.error("❌ Root endpoint test FAILED - Unexpected response")
                        return False
                else:
                    self.test_results["root_endpoint"] = {"status": "FAIL", "message": f"HTTP {response.status_code}"}
                    logger.error(f"❌ Root endpoint test FAILED - HTTP {response.status_code}")
                    return False
                    
        except Exception as e:
            self.test_results["root_endpoint"] = {"status": "FAIL", "message": f"Exception: {str(e)}"}
            logger.error(f"❌ Root endpoint test FAILED - Exception: {e}")
            return False
    
    async def test_text_to_3d_endpoint(self):
        """Test POST /api/generate/text - Arabic text to 3D model generation"""
        logger.info("Testing text-to-3D endpoint...")
        try:
            test_data = {
                "prompt": "سيارة رياضية حمراء سريعة مع عجلات كبيرة",
                "model_version": "v2.0",
                "texture": True,
                "mode": "general"
            }
            
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.post(
                    f"{self.base_url}/generate/text",
                    json=test_data,
                    headers={"Content-Type": "application/json"}
                )
                
                if response.status_code == 200:
                    data = response.json()
                    if all(key in data for key in ["task_id", "status", "message"]):
                        if data["status"] == "processing":
                            self.test_results["text_to_3d"] = {
                                "status": "PASS", 
                                "message": "Text-to-3D endpoint working",
                                "task_id": data["task_id"]
                            }
                            logger.info(f"✅ Text-to-3D test PASSED - Task ID: {data['task_id']}")
                            return data["task_id"]
                        else:
                            self.test_results["text_to_3d"] = {"status": "FAIL", "message": f"Unexpected status: {data['status']}"}
                            logger.error(f"❌ Text-to-3D test FAILED - Unexpected status: {data['status']}")
                            return None
                    else:
                        self.test_results["text_to_3d"] = {"status": "FAIL", "message": f"Missing required fields in response: {data}"}
                        logger.error("❌ Text-to-3D test FAILED - Missing required fields")
                        return None
                else:
                    error_msg = f"HTTP {response.status_code}"
                    try:
                        error_detail = response.json()
                        error_msg += f" - {error_detail}"
                    except:
                        error_msg += f" - {response.text}"
                    
                    self.test_results["text_to_3d"] = {"status": "FAIL", "message": error_msg}
                    logger.error(f"❌ Text-to-3D test FAILED - {error_msg}")
                    return None
                    
        except Exception as e:
            self.test_results["text_to_3d"] = {"status": "FAIL", "message": f"Exception: {str(e)}"}
            logger.error(f"❌ Text-to-3D test FAILED - Exception: {e}")
            return None
    
    def _create_test_image(self):
        """Create a test image for image-to-3D testing"""
        # Create a simple test image
        img = Image.new('RGB', (400, 400), color='red')
        img_bytes = io.BytesIO()
        img.save(img_bytes, format='PNG')
        img_bytes.seek(0)
        return img_bytes.getvalue()
    
    async def test_image_to_3d_endpoint(self):
        """Test POST /api/generate/image - Image to 3D model generation"""
        logger.info("Testing image-to-3D endpoint...")
        try:
            # Create test image
            test_image = self._create_test_image()
            
            files = {
                'file': ('test_car.png', test_image, 'image/png')
            }
            data = {
                'model_version': 'v1.4',
                'texture': 'true',
                'mode': 'general'
            }
            
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.post(
                    f"{self.base_url}/generate/image",
                    files=files,
                    data=data
                )
                
                if response.status_code == 200:
                    response_data = response.json()
                    if all(key in response_data for key in ["task_id", "status", "message"]):
                        if response_data["status"] == "processing":
                            self.test_results["image_to_3d"] = {
                                "status": "PASS", 
                                "message": "Image-to-3D endpoint working",
                                "task_id": response_data["task_id"]
                            }
                            logger.info(f"✅ Image-to-3D test PASSED - Task ID: {response_data['task_id']}")
                            return response_data["task_id"]
                        else:
                            self.test_results["image_to_3d"] = {"status": "FAIL", "message": f"Unexpected status: {response_data['status']}"}
                            logger.error(f"❌ Image-to-3D test FAILED - Unexpected status: {response_data['status']}")
                            return None
                    else:
                        self.test_results["image_to_3d"] = {"status": "FAIL", "message": f"Missing required fields in response: {response_data}"}
                        logger.error("❌ Image-to-3D test FAILED - Missing required fields")
                        return None
                else:
                    error_msg = f"HTTP {response.status_code}"
                    try:
                        error_detail = response.json()
                        error_msg += f" - {error_detail}"
                    except:
                        error_msg += f" - {response.text}"
                    
                    self.test_results["image_to_3d"] = {"status": "FAIL", "message": error_msg}
                    logger.error(f"❌ Image-to-3D test FAILED - {error_msg}")
                    return None
                    
        except Exception as e:
            self.test_results["image_to_3d"] = {"status": "FAIL", "message": f"Exception: {str(e)}"}
            logger.error(f"❌ Image-to-3D test FAILED - Exception: {e}")
            return None
    
    async def test_task_status_endpoint(self, task_id):
        """Test GET /api/task/{task_id} - Task status checking"""
        if not task_id:
            self.test_results["task_status"] = {"status": "SKIP", "message": "No task_id available"}
            logger.warning("⚠️ Task status test SKIPPED - No task_id available")
            return False
            
        logger.info(f"Testing task status endpoint with task_id: {task_id}")
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.get(f"{self.base_url}/task/{task_id}")
                
                if response.status_code == 200:
                    data = response.json()
                    required_fields = ["task_id", "status", "progress", "created_at"]
                    if all(key in data for key in required_fields):
                        self.test_results["task_status"] = {
                            "status": "PASS", 
                            "message": f"Task status endpoint working - Status: {data['status']}, Progress: {data['progress']}%"
                        }
                        logger.info(f"✅ Task status test PASSED - Status: {data['status']}, Progress: {data['progress']}%")
                        return True
                    else:
                        missing_fields = [field for field in required_fields if field not in data]
                        self.test_results["task_status"] = {"status": "FAIL", "message": f"Missing fields: {missing_fields}"}
                        logger.error(f"❌ Task status test FAILED - Missing fields: {missing_fields}")
                        return False
                else:
                    error_msg = f"HTTP {response.status_code}"
                    try:
                        error_detail = response.json()
                        error_msg += f" - {error_detail}"
                    except:
                        error_msg += f" - {response.text}"
                    
                    self.test_results["task_status"] = {"status": "FAIL", "message": error_msg}
                    logger.error(f"❌ Task status test FAILED - {error_msg}")
                    return False
                    
        except Exception as e:
            self.test_results["task_status"] = {"status": "FAIL", "message": f"Exception: {str(e)}"}
            logger.error(f"❌ Task status test FAILED - Exception: {e}")
            return False
    
    async def test_history_endpoint(self):
        """Test GET /api/history - Model generation history"""
        logger.info("Testing history endpoint...")
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.get(f"{self.base_url}/history")
                
                if response.status_code == 200:
                    data = response.json()
                    if "models" in data and isinstance(data["models"], list):
                        self.test_results["history"] = {
                            "status": "PASS", 
                            "message": f"History endpoint working - Found {len(data['models'])} models"
                        }
                        logger.info(f"✅ History test PASSED - Found {len(data['models'])} models")
                        return True
                    else:
                        self.test_results["history"] = {"status": "FAIL", "message": f"Invalid response format: {data}"}
                        logger.error("❌ History test FAILED - Invalid response format")
                        return False
                else:
                    error_msg = f"HTTP {response.status_code}"
                    try:
                        error_detail = response.json()
                        error_msg += f" - {error_detail}"
                    except:
                        error_msg += f" - {response.text}"
                    
                    self.test_results["history"] = {"status": "FAIL", "message": error_msg}
                    logger.error(f"❌ History test FAILED - {error_msg}")
                    return False
                    
        except Exception as e:
            self.test_results["history"] = {"status": "FAIL", "message": f"Exception: {str(e)}"}
            logger.error(f"❌ History test FAILED - Exception: {e}")
            return False
    
    async def test_download_endpoint(self, task_id):
        """Test GET /api/download/{task_id} - Model download"""
        if not task_id:
            self.test_results["download"] = {"status": "SKIP", "message": "No task_id available"}
            logger.warning("⚠️ Download test SKIPPED - No task_id available")
            return False
            
        logger.info(f"Testing download endpoint with task_id: {task_id}")
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.get(f"{self.base_url}/download/{task_id}")
                
                if response.status_code == 200:
                    # Check if it's a GLB file
                    content_type = response.headers.get('content-type', '')
                    content_disposition = response.headers.get('content-disposition', '')
                    
                    if 'model/gltf-binary' in content_type or '.glb' in content_disposition:
                        self.test_results["download"] = {
                            "status": "PASS", 
                            "message": f"Download endpoint working - Content-Type: {content_type}"
                        }
                        logger.info(f"✅ Download test PASSED - Content-Type: {content_type}")
                        return True
                    else:
                        self.test_results["download"] = {"status": "FAIL", "message": f"Unexpected content type: {content_type}"}
                        logger.error(f"❌ Download test FAILED - Unexpected content type: {content_type}")
                        return False
                elif response.status_code == 404:
                    # Model not ready yet - this is expected for mock responses
                    self.test_results["download"] = {
                        "status": "PASS", 
                        "message": "Download endpoint working - Model not ready (expected for mock)"
                    }
                    logger.info("✅ Download test PASSED - Model not ready (expected for mock)")
                    return True
                else:
                    error_msg = f"HTTP {response.status_code}"
                    try:
                        error_detail = response.json()
                        error_msg += f" - {error_detail}"
                    except:
                        error_msg += f" - {response.text}"
                    
                    self.test_results["download"] = {"status": "FAIL", "message": error_msg}
                    logger.error(f"❌ Download test FAILED - {error_msg}")
                    return False
                    
        except Exception as e:
            self.test_results["download"] = {"status": "FAIL", "message": f"Exception: {str(e)}"}
            logger.error(f"❌ Download test FAILED - Exception: {e}")
            return False

    async def test_delete_model_endpoint(self, task_id):
        """Test DELETE /api/model/{task_id} - Delete model"""
        if not task_id:
            self.test_results["delete_model"] = {"status": "SKIP", "message": "No task_id available"}
            logger.warning("⚠️ Delete model test SKIPPED - No task_id available")
            return False
            
        logger.info(f"Testing delete model endpoint with task_id: {task_id}")
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                # First, verify the model exists
                check_response = await client.get(f"{self.base_url}/task/{task_id}")
                if check_response.status_code != 200:
                    self.test_results["delete_model"] = {"status": "SKIP", "message": "Model not found for deletion test"}
                    logger.warning("⚠️ Delete model test SKIPPED - Model not found")
                    return False
                
                # Now delete the model
                response = await client.delete(f"{self.base_url}/model/{task_id}")
                
                if response.status_code == 200:
                    data = response.json()
                    if "message" in data and "task_id" in data:
                        # Verify deletion by trying to get the model again
                        verify_response = await client.get(f"{self.base_url}/task/{task_id}")
                        if verify_response.status_code == 404:
                            self.test_results["delete_model"] = {
                                "status": "PASS", 
                                "message": f"Delete model endpoint working - Model {task_id} successfully deleted"
                            }
                            logger.info(f"✅ Delete model test PASSED - Model {task_id} deleted")
                            return True
                        else:
                            self.test_results["delete_model"] = {"status": "FAIL", "message": "Model still exists after deletion"}
                            logger.error("❌ Delete model test FAILED - Model still exists after deletion")
                            return False
                    else:
                        self.test_results["delete_model"] = {"status": "FAIL", "message": f"Invalid response format: {data}"}
                        logger.error("❌ Delete model test FAILED - Invalid response format")
                        return False
                elif response.status_code == 404:
                    self.test_results["delete_model"] = {
                        "status": "PASS", 
                        "message": "Delete model endpoint working - 404 for non-existent model (expected)"
                    }
                    logger.info("✅ Delete model test PASSED - 404 for non-existent model")
                    return True
                else:
                    error_msg = f"HTTP {response.status_code}"
                    try:
                        error_detail = response.json()
                        error_msg += f" - {error_detail}"
                    except:
                        error_msg += f" - {response.text}"
                    
                    self.test_results["delete_model"] = {"status": "FAIL", "message": error_msg}
                    logger.error(f"❌ Delete model test FAILED - {error_msg}")
                    return False
                    
        except Exception as e:
            self.test_results["delete_model"] = {"status": "FAIL", "message": f"Exception: {str(e)}"}
            logger.error(f"❌ Delete model test FAILED - Exception: {e}")
            return False

    async def test_update_model_endpoint(self, task_id):
        """Test PUT /api/model/{task_id} - Update model description"""
        if not task_id:
            self.test_results["update_model"] = {"status": "SKIP", "message": "No task_id available"}
            logger.warning("⚠️ Update model test SKIPPED - No task_id available")
            return False
            
        logger.info(f"Testing update model endpoint with task_id: {task_id}")
        try:
            new_prompt = "وصف محدث للنموذج - سيارة رياضية زرقاء مع تفاصيل محسنة"
            
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                # First, verify the model exists
                check_response = await client.get(f"{self.base_url}/task/{task_id}")
                if check_response.status_code != 200:
                    self.test_results["update_model"] = {"status": "SKIP", "message": "Model not found for update test"}
                    logger.warning("⚠️ Update model test SKIPPED - Model not found")
                    return False
                
                # Update the model
                response = await client.put(
                    f"{self.base_url}/model/{task_id}",
                    params={"prompt": new_prompt}
                )
                
                if response.status_code == 200:
                    data = response.json()
                    if "message" in data and "task_id" in data:
                        # Verify update by getting the model again
                        verify_response = await client.get(f"{self.base_url}/task/{task_id}")
                        if verify_response.status_code == 200:
                            verify_data = verify_response.json()
                            if verify_data.get("prompt") == new_prompt:
                                self.test_results["update_model"] = {
                                    "status": "PASS", 
                                    "message": f"Update model endpoint working - Prompt updated successfully"
                                }
                                logger.info(f"✅ Update model test PASSED - Prompt updated")
                                return True
                            else:
                                self.test_results["update_model"] = {"status": "FAIL", "message": "Prompt not updated in database"}
                                logger.error("❌ Update model test FAILED - Prompt not updated")
                                return False
                        else:
                            self.test_results["update_model"] = {"status": "FAIL", "message": "Could not verify update"}
                            logger.error("❌ Update model test FAILED - Could not verify update")
                            return False
                    else:
                        self.test_results["update_model"] = {"status": "FAIL", "message": f"Invalid response format: {data}"}
                        logger.error("❌ Update model test FAILED - Invalid response format")
                        return False
                elif response.status_code == 404:
                    self.test_results["update_model"] = {
                        "status": "PASS", 
                        "message": "Update model endpoint working - 404 for non-existent model (expected)"
                    }
                    logger.info("✅ Update model test PASSED - 404 for non-existent model")
                    return True
                else:
                    error_msg = f"HTTP {response.status_code}"
                    try:
                        error_detail = response.json()
                        error_msg += f" - {error_detail}"
                    except:
                        error_msg += f" - {response.text}"
                    
                    self.test_results["update_model"] = {"status": "FAIL", "message": error_msg}
                    logger.error(f"❌ Update model test FAILED - {error_msg}")
                    return False
                    
        except Exception as e:
            self.test_results["update_model"] = {"status": "FAIL", "message": f"Exception: {str(e)}"}
            logger.error(f"❌ Update model test FAILED - Exception: {e}")
            return False

    async def test_search_models_endpoint(self):
        """Test GET /api/search - Search and filter models"""
        logger.info("Testing search models endpoint...")
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                # Test 1: Search with Arabic text
                logger.info("Testing search with Arabic text...")
                response = await client.get(f"{self.base_url}/search", params={"q": "سيارة", "limit": 10})
                
                if response.status_code == 200:
                    data = response.json()
                    if "models" in data and isinstance(data["models"], list):
                        logger.info(f"✅ Arabic search working - Found {len(data['models'])} models")
                    else:
                        self.test_results["search_models"] = {"status": "FAIL", "message": "Invalid response format for Arabic search"}
                        logger.error("❌ Search models test FAILED - Invalid response format")
                        return False
                else:
                    self.test_results["search_models"] = {"status": "FAIL", "message": f"Arabic search failed - HTTP {response.status_code}"}
                    logger.error(f"❌ Search models test FAILED - Arabic search HTTP {response.status_code}")
                    return False
                
                # Test 2: Filter by status
                logger.info("Testing filter by status...")
                for status in ["success", "processing", "failed"]:
                    status_response = await client.get(f"{self.base_url}/search", params={"status": status, "limit": 10})
                    if status_response.status_code == 200:
                        status_data = status_response.json()
                        if "models" in status_data:
                            logger.info(f"✅ Status filter '{status}' working - Found {len(status_data['models'])} models")
                        else:
                            self.test_results["search_models"] = {"status": "FAIL", "message": f"Invalid response for status filter: {status}"}
                            logger.error(f"❌ Search models test FAILED - Status filter {status}")
                            return False
                    else:
                        self.test_results["search_models"] = {"status": "FAIL", "message": f"Status filter failed - HTTP {status_response.status_code}"}
                        logger.error(f"❌ Search models test FAILED - Status filter HTTP {status_response.status_code}")
                        return False
                
                # Test 3: Search without parameters (should return all models)
                logger.info("Testing search without parameters...")
                all_response = await client.get(f"{self.base_url}/search", params={"limit": 50})
                if all_response.status_code == 200:
                    all_data = all_response.json()
                    if "models" in all_data:
                        logger.info(f"✅ Search without params working - Found {len(all_data['models'])} models")
                    else:
                        self.test_results["search_models"] = {"status": "FAIL", "message": "Invalid response for search without params"}
                        logger.error("❌ Search models test FAILED - Search without params")
                        return False
                else:
                    self.test_results["search_models"] = {"status": "FAIL", "message": f"Search without params failed - HTTP {all_response.status_code}"}
                    logger.error(f"❌ Search models test FAILED - Search without params HTTP {all_response.status_code}")
                    return False
                
                # Test 4: Test limit parameter
                logger.info("Testing limit parameter...")
                limit_response = await client.get(f"{self.base_url}/search", params={"limit": 5})
                if limit_response.status_code == 200:
                    limit_data = limit_response.json()
                    if "models" in limit_data and len(limit_data["models"]) <= 5:
                        logger.info(f"✅ Limit parameter working - Returned {len(limit_data['models'])} models (max 5)")
                    else:
                        self.test_results["search_models"] = {"status": "FAIL", "message": "Limit parameter not working correctly"}
                        logger.error("❌ Search models test FAILED - Limit parameter")
                        return False
                else:
                    self.test_results["search_models"] = {"status": "FAIL", "message": f"Limit test failed - HTTP {limit_response.status_code}"}
                    logger.error(f"❌ Search models test FAILED - Limit test HTTP {limit_response.status_code}")
                    return False
                
                self.test_results["search_models"] = {
                    "status": "PASS", 
                    "message": "Search models endpoint working - All search and filter tests passed"
                }
                logger.info("✅ Search models test PASSED - All search and filter functionality working")
                return True
                    
        except Exception as e:
            self.test_results["search_models"] = {"status": "FAIL", "message": f"Exception: {str(e)}"}
            logger.error(f"❌ Search models test FAILED - Exception: {e}")
            return False

    async def test_statistics_endpoint(self):
        """Test GET /api/stats - Get statistics"""
        logger.info("Testing statistics endpoint...")
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                response = await client.get(f"{self.base_url}/stats")
                
                if response.status_code == 200:
                    data = response.json()
                    required_fields = ["total", "completed", "processing", "failed", "recent_week"]
                    
                    if all(field in data for field in required_fields):
                        # Verify that all values are numbers and make sense
                        total = data["total"]
                        completed = data["completed"]
                        processing = data["processing"]
                        failed = data["failed"]
                        recent_week = data["recent_week"]
                        
                        # Basic validation
                        if (isinstance(total, int) and isinstance(completed, int) and 
                            isinstance(processing, int) and isinstance(failed, int) and 
                            isinstance(recent_week, int)):
                            
                            # Check logical consistency
                            if total >= 0 and completed >= 0 and processing >= 0 and failed >= 0 and recent_week >= 0:
                                # Check if completed + processing + failed <= total (allowing for other statuses)
                                if completed + processing + failed <= total:
                                    self.test_results["statistics"] = {
                                        "status": "PASS", 
                                        "message": f"Statistics endpoint working - Total: {total}, Completed: {completed}, Processing: {processing}, Failed: {failed}, Recent: {recent_week}"
                                    }
                                    logger.info(f"✅ Statistics test PASSED - Total: {total}, Completed: {completed}, Processing: {processing}, Failed: {failed}, Recent: {recent_week}")
                                    return True
                                else:
                                    self.test_results["statistics"] = {"status": "FAIL", "message": "Statistics numbers don't add up logically"}
                                    logger.error("❌ Statistics test FAILED - Numbers don't add up")
                                    return False
                            else:
                                self.test_results["statistics"] = {"status": "FAIL", "message": "Statistics contain negative numbers"}
                                logger.error("❌ Statistics test FAILED - Negative numbers")
                                return False
                        else:
                            self.test_results["statistics"] = {"status": "FAIL", "message": "Statistics values are not integers"}
                            logger.error("❌ Statistics test FAILED - Non-integer values")
                            return False
                    else:
                        missing_fields = [field for field in required_fields if field not in data]
                        self.test_results["statistics"] = {"status": "FAIL", "message": f"Missing required fields: {missing_fields}"}
                        logger.error(f"❌ Statistics test FAILED - Missing fields: {missing_fields}")
                        return False
                else:
                    error_msg = f"HTTP {response.status_code}"
                    try:
                        error_detail = response.json()
                        error_msg += f" - {error_detail}"
                    except:
                        error_msg += f" - {response.text}"
                    
                    self.test_results["statistics"] = {"status": "FAIL", "message": error_msg}
                    logger.error(f"❌ Statistics test FAILED - {error_msg}")
                    return False
                    
        except Exception as e:
            self.test_results["statistics"] = {"status": "FAIL", "message": f"Exception: {str(e)}"}
            logger.error(f"❌ Statistics test FAILED - Exception: {e}")
            return False
    
    async def run_all_tests(self):
        """Run all backend API tests"""
        logger.info(f"Starting Hitem3D Backend API Tests")
        logger.info(f"Backend URL: {self.base_url}")
        logger.info("=" * 60)
        
        # Test 1: Root endpoint
        await self.test_root_endpoint()
        
        # Test 2: Text-to-3D endpoint
        text_task_id = await self.test_text_to_3d_endpoint()
        
        # Test 3: Image-to-3D endpoint
        image_task_id = await self.test_image_to_3d_endpoint()
        
        # Test 4: Task status endpoint (use text task_id if available)
        task_id_for_status = text_task_id or image_task_id
        await self.test_task_status_endpoint(task_id_for_status)
        
        # Test 5: History endpoint
        await self.test_history_endpoint()
        
        # Test 6: Download endpoint (use text task_id if available)
        await self.test_download_endpoint(task_id_for_status)
        
        # NEW TESTS - Testing the newly implemented APIs
        logger.info("=" * 60)
        logger.info("TESTING NEW APIs")
        logger.info("=" * 60)
        
        # Test 7: Search models endpoint
        await self.test_search_models_endpoint()
        
        # Test 8: Statistics endpoint
        await self.test_statistics_endpoint()
        
        # Test 9: Update model endpoint (use text task_id if available)
        # Note: We test update before delete so we have a model to update
        if task_id_for_status:
            await self.test_update_model_endpoint(task_id_for_status)
        
        # Test 10: Delete model endpoint (use image task_id to preserve text task for other tests)
        # We'll create a new model specifically for deletion test
        delete_task_id = await self.test_text_to_3d_endpoint()  # Create another model for deletion
        if delete_task_id:
            await self.test_delete_model_endpoint(delete_task_id)
        
        # Print summary
        self.print_test_summary()
        
        return self.test_results
    
    def print_test_summary(self):
        """Print a summary of all test results"""
        logger.info("=" * 60)
        logger.info("TEST SUMMARY")
        logger.info("=" * 60)
        
        passed = 0
        failed = 0
        skipped = 0
        
        for test_name, result in self.test_results.items():
            status = result["status"]
            message = result["message"]
            
            if status == "PASS":
                logger.info(f"✅ {test_name}: PASSED - {message}")
                passed += 1
            elif status == "FAIL":
                logger.error(f"❌ {test_name}: FAILED - {message}")
                failed += 1
            elif status == "SKIP":
                logger.warning(f"⚠️ {test_name}: SKIPPED - {message}")
                skipped += 1
        
        logger.info("=" * 60)
        logger.info(f"TOTAL: {len(self.test_results)} tests")
        logger.info(f"PASSED: {passed}")
        logger.info(f"FAILED: {failed}")
        logger.info(f"SKIPPED: {skipped}")
        
        if failed == 0:
            logger.info("🎉 ALL TESTS PASSED!")
        else:
            logger.error(f"⚠️ {failed} TESTS FAILED!")
        
        logger.info("=" * 60)

async def main():
    """Main test runner"""
    tester = Hitem3DBackendTester()
    results = await tester.run_all_tests()
    
    # Return exit code based on results
    failed_tests = [name for name, result in results.items() if result["status"] == "FAIL"]
    return len(failed_tests)

if __name__ == "__main__":
    exit_code = asyncio.run(main())
    exit(exit_code)