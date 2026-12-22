package com.projectnow.blocker

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class FloatingWindowTest {
  @Test
  fun overlaysOfOtherAppsFloat() {
    assertTrue(BlockerService.isFloatingWindow("android.widget.FrameLayout"))
    assertTrue(BlockerService.isFloatingWindow("android.view.ViewGroup"))
  }

  @Test
  fun activitiesAndDialogsAreScreens() {
    assertFalse(BlockerService.isFloatingWindow("com.example.MainActivity"))
    assertFalse(BlockerService.isFloatingWindow("android.app.AlertDialog"))
    assertFalse(BlockerService.isFloatingWindow(null))
  }
}
