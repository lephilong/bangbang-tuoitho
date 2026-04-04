import cv2
import numpy as np
from PIL import Image

INPUT_PATH = r"D:\ToolLo\WeVerify\bangbang-tuoitho\client\public\assets\Kurumi.png"
TURRET_PATH = r"D:\ToolLo\WeVerify\bangbang-tuoitho\client\public\assets\Kurumi_turret.png"
BODY_PATH = r"D:\ToolLo\WeVerify\bangbang-tuoitho\client\public\assets\Kurumi_body.png"

def make_white_transparent_cv(img_bgr):
    # Convert BGR to BGRA
    bgra = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2BGRA)
    # Define upper and lower bounds for white/near-white
    lower_white = np.array([240, 240, 240, 255])
    upper_white = np.array([255, 255, 255, 255])
    # Create mask where image is white
    mask = cv2.inRange(bgra, lower_white, upper_white)
    # Set transparency for white pixels
    bgra[mask == 255] = (255, 255, 255, 0)
    return bgra

# Load images
img = cv2.imread(INPUT_PATH)
turret = cv2.imread(TURRET_PATH)

if img is None or turret is None:
    print("Cannot find images!")
    exit(1)

# Template matching to find turret location inside the original image
res = cv2.matchTemplate(img, turret, cv2.TM_CCOEFF_NORMED)
min_val, max_val, min_loc, max_loc = cv2.minMaxLoc(res)

top_left = max_loc
h, w = turret.shape[:2]
bottom_right = (top_left[0] + w, top_left[1] + h)

# Create an empty mask
mask = np.zeros(img.shape[:2], dtype=np.uint8)

# The turret image itself may contain white background inside its bounding box
# So we only want to inpaint the NON-WHITE part of the turret!
gray_turret = cv2.cvtColor(turret, cv2.COLOR_BGR2GRAY)
_, turret_mask = cv2.threshold(gray_turret, 240, 255, cv2.THRESH_BINARY_INV)

# Place the turret mask into the full image mask at the exact location
mask[top_left[1]:bottom_right[1], top_left[0]:bottom_right[0]] = turret_mask

# Now use Telea Inpainting to fill the masked region using surrounding body armor
print("Inpainting missing region...")
inpainted = cv2.inpaint(img, mask, 15, cv2.INPAINT_TELEA)

# Make the white background transparent
final_body = make_white_transparent_cv(inpainted)

# Save the final body
cv2.imwrite(BODY_PATH, final_body)
print(f"Success! Body saved to {BODY_PATH}")
