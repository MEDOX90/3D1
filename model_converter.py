"""
Model format converter service
Converts 3D models between different formats (GLB, OBJ, FBX)
"""
import tempfile
import logging
from pathlib import Path
from typing import Tuple, Optional
import io

logger = logging.getLogger(__name__)

class ModelConverter:
    """Service for converting 3D model formats"""
    
    @staticmethod
    async def convert_glb_to_obj(glb_data: bytes) -> Tuple[bytes, bytes, str]:
        """
        Convert GLB to OBJ format
        Returns: (obj_data, mtl_data, texture_filename)
        """
        try:
            import trimesh
            
            # Load GLB from bytes
            with tempfile.NamedTemporaryFile(suffix='.glb', delete=False) as tmp:
                tmp.write(glb_data)
                tmp_path = tmp.name
            
            # Load with trimesh
            mesh = trimesh.load(tmp_path, force='mesh')
            
            # Export to OBJ format
            obj_export = trimesh.exchange.obj.export_obj(mesh, return_texture=True)
            
            # Clean up temp file
            Path(tmp_path).unlink()
            
            # Parse the export
            if isinstance(obj_export, tuple):
                obj_data = obj_export[0].encode('utf-8')
                mtl_data = obj_export[1].encode('utf-8') if len(obj_export) > 1 else b""
                texture = obj_export[2] if len(obj_export) > 2 else None
            else:
                obj_data = obj_export.encode('utf-8')
                mtl_data = b""
                texture = None
            
            return obj_data, mtl_data, "texture.png" if texture else None
            
        except Exception as e:
            logger.error(f"Error converting GLB to OBJ: {e}")
            raise ValueError(f"Failed to convert GLB to OBJ: {str(e)}")
    
    @staticmethod
    async def convert_glb_to_fbx(glb_data: bytes) -> bytes:
        """
        Convert GLB to FBX format
        Note: This is a simplified conversion. For production, consider using Blender or Assimp
        """
        try:
            import trimesh
            
            # Load GLB from bytes
            with tempfile.NamedTemporaryFile(suffix='.glb', delete=False) as tmp:
                tmp.write(glb_data)
                tmp_path = tmp.name
            
            # Load with trimesh
            mesh = trimesh.load(tmp_path, force='mesh')
            
            # Export to FBX
            # Note: trimesh has limited FBX support, this creates a basic FBX
            with tempfile.NamedTemporaryFile(suffix='.fbx', delete=False) as out_tmp:
                out_path = out_tmp.name
            
            mesh.export(out_path, file_type='fbx')
            
            # Read the FBX file
            with open(out_path, 'rb') as f:
                fbx_data = f.read()
            
            # Clean up temp files
            Path(tmp_path).unlink()
            Path(out_path).unlink()
            
            return fbx_data
            
        except Exception as e:
            logger.error(f"Error converting GLB to FBX: {e}")
            # If trimesh FBX export fails, return GLB as fallback
            logger.warning("FBX export not fully supported, consider using Blender for better results")
            raise ValueError(f"Failed to convert GLB to FBX: {str(e)}")
    
    @staticmethod
    async def get_model_info(glb_data: bytes) -> dict:
        """Get information about a 3D model"""
        try:
            import trimesh
            
            with tempfile.NamedTemporaryFile(suffix='.glb', delete=False) as tmp:
                tmp.write(glb_data)
                tmp_path = tmp.name
            
            mesh = trimesh.load(tmp_path, force='mesh')
            
            info = {
                "vertices": len(mesh.vertices),
                "faces": len(mesh.faces),
                "bounds": mesh.bounds.tolist(),
                "is_watertight": mesh.is_watertight,
                "volume": float(mesh.volume) if mesh.is_volume else None,
                "area": float(mesh.area)
            }
            
            Path(tmp_path).unlink()
            
            return info
            
        except Exception as e:
            logger.error(f"Error getting model info: {e}")
            return {}
